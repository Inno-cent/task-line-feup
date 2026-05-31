import { Router, Request, Response } from 'express'
import db from '../db'
import { requireAuth } from '../middleware/auth'
import type { SessionDraft, DailySummary, ApiResponse } from '@tasklineup/shared'

const router = Router()

// Apply requireAuth to ALL routes in this file.
// router.use() runs middleware before every route handler below it.
// This means every sessions endpoint requires a valid JWT — no exceptions.
router.use(requireAuth)

// ─── POST /sessions ───────────────────────────────────────────────────────────
// Called by the VS Code extension to log a completed session.
// The extension sends a SessionDraft (no id or userId — server assigns those).

router.post('/', async (req: Request, res: Response) => {
  const draft = req.body as SessionDraft

  const session = await db.session.create({
    data: {
      userId: req.userId!,         // from the JWT, verified by requireAuth
      repoName: draft.repoName,
      filePath: draft.filePath,
      language: draft.language,
      branch: draft.branch,
      startedAt: new Date(draft.startedAt),  // convert ISO string to Date for PostgreSQL
      endedAt: new Date(draft.endedAt),
      durationSeconds: draft.durationSeconds,
    }
  })

  res.status(201).json({ success: true, data: session } satisfies ApiResponse<typeof session>)
})

// ─── GET /sessions/today ──────────────────────────────────────────────────────
// Called by the dashboard to get a full summary of today's coding activity.
// We aggregate language and repo time server-side — the browser just renders.

router.get('/today', async (req: Request, res: Response) => {
  // Build date range for "today" in UTC
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)

  const sessions = await db.session.findMany({
    where: {
      userId: req.userId!,
      startedAt: { gte: today, lt: tomorrow }
    },
    orderBy: { startedAt: 'asc' }
  })

  // Aggregate seconds per language and repo using a simple for loop.
  // The ?? 0 operator returns 0 if the key doesn't exist yet in the object
  // (nullish coalescing — a cleaner way to write || 0 for this case).
  const languages: Record<string, number> = {}
  const repos: Record<string, number> = {}

  for (const session of sessions) {
    languages[session.language] = (languages[session.language] ?? 0) + session.durationSeconds
    repos[session.repoName] = (repos[session.repoName] ?? 0) + session.durationSeconds
  }

  const totalSeconds = sessions.reduce((sum, s) => sum + s.durationSeconds, 0)

  const summary: DailySummary = {
    date: today.toISOString().split('T')[0],
    totalSeconds,
    // Convert Date objects back to ISO strings to match our shared Session type
    sessions: sessions.map(s => ({
      ...s,
      startedAt: s.startedAt.toISOString(),
      endedAt: s.endedAt.toISOString(),
    })),
    languages,
    repos
  }

  res.json({ success: true, data: summary } satisfies ApiResponse<DailySummary>)
})

export default router
