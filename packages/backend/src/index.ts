// dotenv/config must be the FIRST import in the entire application.
// It reads packages/backend/.env and loads everything into process.env.
// If any other module imports before this and reads process.env, it gets
// undefined. Order matters — this line must stay at the top.
import 'dotenv/config'

import express from 'express'
import cors from 'cors'
import authRoutes from './routes/auth'
import sessionRoutes from './routes/sessions'
import standupRoutes from './routes/standup'

// ─── Validate environment variables on startup ────────────────────────────────
// Fail fast: if a required env var is missing, crash immediately with a clear
// message rather than letting the app start and fail mysteriously later.
// This is much easier to debug than "Cannot read property of undefined"
// somewhere deep in a route handler.

const required = ['DATABASE_URL', 'JWT_SECRET', 'ANTHROPIC_API_KEY']
for (const key of required) {
  if (!process.env[key]) {
    throw new Error(
      `Missing required environment variable: ${key}\n` +
      `Make sure packages/backend/.env exists and contains ${key}`
    )
  }
}

// ─── App setup ───────────────────────────────────────────────────────────────

const app = express()
const PORT = process.env.PORT ?? 3001

// CORS middleware — tells browsers which origins are allowed to make requests.
// Without this, your dashboard on localhost:5173 would be blocked from
// calling your backend on localhost:3001 (different ports = different origins).
app.use(cors({
  origin: [
    'http://localhost:5173',  // Vite dev server (dashboard)
    'http://localhost:4173',  // Vite preview
    /^chrome-extension:\/\//  // Chrome extension (any ID)
  ],
  credentials: true           // allows cookies and auth headers
}))

// Parse incoming request bodies as JSON.
// Without this, req.body would always be undefined.
// express.json() reads the raw bytes, parses them, and puts the result on req.body.
app.use(express.json())

// ─── Routes ──────────────────────────────────────────────────────────────────
// Each route file handles one resource.
// The first argument is the path prefix — all routes inside authRoutes
// will be prefixed with /auth, so router.post('/login') becomes POST /auth/login.

app.use('/auth', authRoutes)
app.use('/sessions', sessionRoutes)
app.use('/standup', standupRoutes)

// ─── Health check ─────────────────────────────────────────────────────────────
// A simple endpoint with no auth that confirms the server is running.
// Useful for deployment platforms (Railway, Render) that ping this to
// know if the app is healthy. Also useful for manual debugging — if this
// responds, you know the server started correctly.

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'tasklineup-backend'
  })
})

// ─── Start server ─────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`\n🚀 tasklineup backend running on http://localhost:${PORT}`)
  console.log(`   Health check: http://localhost:${PORT}/health\n`)
})
