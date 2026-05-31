import { Router, Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import db from '../db'
import type { LoginRequest, RegisterRequest, AuthResponse, ApiResponse } from '@tasklineup/shared'

const router = Router()

// ─── POST /auth/register ─────────────────────────────────────────────────────

router.post('/register', async (req: Request, res: Response) => {
  const { email, password, name } = req.body as RegisterRequest

  if (!email || !password || !name) {
    res.status(400).json({
      success: false,
      error: 'email, password and name are required'
    } satisfies ApiResponse<never>)
    return
  }

  // Check if this email is already registered
  const existing = await db.user.findUnique({ where: { email } })
  if (existing) {
    res.status(409).json({
      success: false,
      error: 'Email already in use'
    } satisfies ApiResponse<never>)
    return
  }

  // Hash the password before storing.
  // bcrypt.hash(password, saltRounds) — saltRounds controls how many times
  // the hashing algorithm runs. 10 is the industry standard: secure enough
  // that brute force is impractical, fast enough that login doesn't lag.
  const passwordHash = await bcrypt.hash(password, 10)

  const user = await db.user.create({
    data: { email, passwordHash, name }
  })

  // Sign a JWT containing the userId.
  // The payload { userId } is what gets embedded in the token.
  // Anyone who presents this token proves they authenticated as this user.
  // The JWT_SECRET is what makes it unforgeable — only our server knows it.
  const token = jwt.sign(
    { userId: user.id },
    process.env.JWT_SECRET!,
    { expiresIn: '30d' }
  )

  const response: ApiResponse<AuthResponse> = {
    success: true,
    data: { token, userId: user.id, name: user.name }
  }

  res.status(201).json(response)
})

// ─── POST /auth/login ────────────────────────────────────────────────────────

router.post('/login', async (req: Request, res: Response) => {
  const { email, password } = req.body as LoginRequest

  if (!email || !password) {
    res.status(400).json({
      success: false,
      error: 'email and password are required'
    } satisfies ApiResponse<never>)
    return
  }

  const user = await db.user.findUnique({ where: { email } })

  // Security note: we return the same error message whether the email
  // doesn't exist OR the password is wrong. If we distinguished between
  // the two, attackers could use that to discover which emails are registered
  // (called "user enumeration"). Same message = no information leak.
  if (!user) {
    res.status(401).json({
      success: false,
      error: 'Invalid email or password'
    } satisfies ApiResponse<never>)
    return
  }

  // bcrypt.compare hashes the submitted password the same way and checks
  // if the result matches the stored hash. The original password is never
  // recoverable from the hash — that's the point.
  const passwordMatches = await bcrypt.compare(password, user.passwordHash)
  if (!passwordMatches) {
    res.status(401).json({
      success: false,
      error: 'Invalid email or password'
    } satisfies ApiResponse<never>)
    return
  }

  const token = jwt.sign(
    { userId: user.id },
    process.env.JWT_SECRET!,
    { expiresIn: '30d' }
  )

  const response: ApiResponse<AuthResponse> = {
    success: true,
    data: { token, userId: user.id, name: user.name }
  }

  res.json(response)
})

export default router
