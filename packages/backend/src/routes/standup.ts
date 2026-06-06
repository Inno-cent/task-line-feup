import { Router, Request, Response } from 'express'
import Anthropic from '@anthropic-ai/sdk'
import db from '../db'
import { requireAuth } from '../middleware/auth'
import type { Standup, ApiResponse } from '@tasklineup/shared'

const router = Router()

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

router.use(requireAuth)

// ─── POST /standup/generate ───────────────────────────────────────────────────
// Generates a standup for today using Claude.
// If one already exists for today, returns it immediately — no API call needed.

router.post('/generate', async (req: Request, res: Response) => {
  const today = new Date().toISOString().split('T')[0] // "YYYY-MM-DD"

  // Return cached standup if already generated today
  const existing = await db.standup.findUnique({
    where: { userId_date: { userId: req.userId!, date: today } }
  })

  if (existing) {
    res.json({
      success: true,
      data: {
        ...existing,
        generatedAt: existing.generatedAt.toISOString()
      }
    } satisfies ApiResponse<Standup>)
    return
  }

  // Fetch today's sessions to give Claude context
  const sessions = await db.session.findMany({
    where: {
      userId: req.userId!,
      startedAt: {
        gte: new Date(today),
        lt: new Date(new Date(today).getTime() + 86400000)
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

  // Build a readable summary for Claude
  // We group by project and list files touched
  const sessionSummary = sessions.map(s => {
    const mins = Math.round(s.durationSeconds / 60)
    const files = s.filesPaths.length > 0
      ? `\n  Files: ${s.filesPaths.slice(0, 5).join(', ')}${s.filesPaths.length > 5 ? ` (+${s.filesPaths.length - 5} more)` : ''}`
      : ''
    return `- Project: ${s.projectName} for ${mins} minutes${files}`
  }).join('\n')

  // We ask Claude for plain text with bullet points.
  // Plain text is simpler than JSON — no parsing needed, less can go wrong.
  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 300,
    messages: [{
      role: 'user',
      content: `You are a developer assistant. Based on these coding sessions, write a daily standup update.

Format: exactly 3 bullet points starting with "•"
- What was worked on (mention project names)
- Any progress or decisions made
- What is next or any blockers

Be specific and concise. Use past tense. No preamble, no sign-off — just the 3 bullets.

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

  const standup = await db.standup.create({
    data: {
      userId: req.userId!,
      date: today,
      content: content.text.trim()
    }
  })

  res.status(201).json({
    success: true,
    data: {
      ...standup,
      generatedAt: standup.generatedAt.toISOString()
    }
  } satisfies ApiResponse<Standup>)
})

// ─── GET /standup/:date ───────────────────────────────────────────────────────
// Retrieves a previously generated standup for a specific date.
// Date format: "YYYY-MM-DD"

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

  res.json({
    success: true,
    data: {
      ...standup,
      generatedAt: standup.generatedAt.toISOString()
    }
  } satisfies ApiResponse<Standup>)
})

export default router