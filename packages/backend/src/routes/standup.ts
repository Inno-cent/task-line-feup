import { Router, Request, Response } from 'express'
import Anthropic from '@anthropic-ai/sdk'
import db from '../db'
import { requireAuth } from '../middleware/auth'
import type { Standup, ApiResponse } from '@tasklineup/shared'

const router = Router()

// Anthropic client — created once at module level, not inside each handler.
// Same reasoning as the Prisma singleton: one instance, reused across requests.
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

router.use(requireAuth)

// ─── POST /standup/generate ───────────────────────────────────────────────────
// Generates a standup for today using Claude.
// If one already exists for today, returns it immediately — no API call needed.
// This saves money and makes the response instant on repeat visits.

router.post('/generate', async (req: Request, res: Response) => {
  const today = new Date().toISOString().split('T')[0] // "YYYY-MM-DD"

  // Check if we already generated one today
  const existing = await db.standup.findUnique({
    where: { userId_date: { userId: req.userId!, date: today } }
  })

  if (existing) {
    res.json({ success: true, data: existing } satisfies ApiResponse<Standup>)
    return
  }

  // Fetch today's sessions to give Claude context
  const sessions = await db.session.findMany({
    where: {
      userId: req.userId!,
      startedAt: {
        gte: new Date(today),
        lt: new Date(new Date(today).getTime() + 86400000) // +24 hours in ms
      }
    }
  })

  if (sessions.length === 0) {
    res.status(400).json({
      success: false,
      error: 'No sessions recorded today — nothing to generate a standup from'
    } satisfies ApiResponse<never>)
    return
  }

  // Build a readable summary of today's work to send to Claude.
  // We convert durationSeconds to minutes for readability.
  const sessionSummary = sessions.map(s =>
    `- ${s.repoName} (${s.language}) on branch "${s.branch}" for ${Math.round(s.durationSeconds / 60)} minutes`
  ).join('\n')

  // Prompt engineering notes:
  // - We tell Claude exactly what format to respond in (JSON array of 3 strings)
  // - We say "ONLY" to prevent Claude adding preamble text that would break JSON.parse()
  // - We give specific instructions: past tense, one sentence each, third bullet for blockers
  // - We pass the raw session data so Claude has real context, not generic output
  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 300,
    messages: [{
      role: 'user',
      content: `You are a developer assistant. Based on these coding sessions, write exactly 3 standup bullets.

Rules:
- Each bullet is one sentence
- Written in past tense
- Specific about what was worked on (mention repo/feature names)
- Third bullet mentions what is next or flags a blocker if apparent
- Respond ONLY with a JSON array of 3 strings, no other text, no markdown

Today's coding sessions:
${sessionSummary}`
    }]
  })

  const content = message.content[0]
  if (content.type !== 'text') {
    res.status(500).json({
      success: false,
      error: 'Unexpected response format from AI'
    } satisfies ApiResponse<never>)
    return
  }

  let bullets: string[]
  try {
    // Strip any accidental markdown code fences Claude might add
    const cleaned = content.text.replace(/```json|```/g, '').trim()
    bullets = JSON.parse(cleaned)
  } catch {
    res.status(500).json({
      success: false,
      error: 'Could not parse AI response as JSON'
    } satisfies ApiResponse<never>)
    return
  }

  // Store the standup so we don't regenerate it on the next request
  const standup = await db.standup.create({
    data: { userId: req.userId!, date: today, bullets }
  })

  res.status(201).json({ success: true, data: standup } satisfies ApiResponse<typeof standup>)
})

// ─── GET /standup/:date ───────────────────────────────────────────────────────
// Retrieves a previously generated standup for a specific date.
// Date format: "YYYY-MM-DD" e.g. GET /standup/2025-05-07

router.get('/:date', async (req: Request, res: Response) => {
  const standup = await db.standup.findUnique({
    where: { userId_date: { userId: req.userId!, date: req.params.date } }
  })

  if (!standup) {
    res.status(404).json({
      success: false,
      error: 'No standup found for this date'
    } satisfies ApiResponse<never>)
    return
  }

  res.json({ success: true, data: standup } satisfies ApiResponse<Standup>)
})

export default router
