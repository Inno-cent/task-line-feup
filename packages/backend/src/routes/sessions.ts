import { Router, Request, Response } from 'express'
import db from '../db'
import { requireAuth } from '../middleware/auth'
import type { SessionDraft, DailySummary, ApiResponse } from '@tasklineup/shared'

const router = Router()

router.use(requireAuth)

// ─── POST /sessions ───────────────────────────────────────────────────────────
// Called by the VS Code extension to log a completed session.
// The extension sends a SessionDraft — no id or userId, server assigns those.

router.post('/', async (req: Request, res: Response) => {
  const draft = req.body as SessionDraft

  if (!draft.projectName || !draft.startedAt || !draft.endedAt || !draft.durationSeconds) {
    res.status(400).json({
      success: false,
      error: 'projectName, startedAt, endedAt and durationSeconds are required'
    } satisfies ApiResponse<never>)
    return
  }

  const session = await db.session.create({
    data: {
      userId: req.userId!,
      projectName: draft.projectName,
      filesPaths: draft.filesPaths ?? [],
      startedAt: new Date(draft.startedAt),
      endedAt: new Date(draft.endedAt),
      durationSeconds: draft.durationSeconds,
    }
  })

  // Convert Date objects back to ISO strings to match the shared Session type
  res.status(201).json({
    success: true,
    data: {
      ...session,
      startedAt: session.startedAt.toISOString(),
      endedAt: session.endedAt.toISOString(),
    }
  } satisfies ApiResponse<any>)
})

// ─── GET /sessions/today ──────────────────────────────────────────────────────
// Called by the dashboard to get a full summary of today's coding activity.
// Aggregates time per project server-side — the browser just renders.

router.get('/today', async (req: Request, res: Response) => {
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

  // Aggregate seconds per project
  const projectMap: Record<string, number> = {}
  for (const session of sessions) {
    projectMap[session.projectName] = (projectMap[session.projectName] ?? 0) + session.durationSeconds
  }

  const projects = Object.entries(projectMap).map(([projectName, totalSeconds]) => ({
    projectName,
    totalSeconds
  }))

  const totalSeconds = sessions.reduce((sum, s) => sum + s.durationSeconds, 0)

  const summary: DailySummary = {
    date: today.toISOString().split('T')[0],
    totalSeconds,
    sessions: sessions.map(s => ({
      ...s,
      startedAt: s.startedAt.toISOString(),
      endedAt: s.endedAt.toISOString(),
    })),
    projects
  }

  res.json({ success: true, data: summary } satisfies ApiResponse<DailySummary>)
})

export default router