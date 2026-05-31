import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'

// Extend Express's built-in Request type to include userId.
// Without this, TypeScript would error whenever we write req.userId
// because it doesn't exist on Express's default Request interface.
// This declaration merges our addition into Express's type globally.
declare global {
  namespace Express {
    interface Request {
      userId?: string
    }
  }
}

// requireAuth is a middleware function — it runs before the route handler
// on any route that needs a logged-in user.
//
// Middleware signature: (req, res, next) => void
// - If auth fails: call res.json() to send an error and stop the chain
// - If auth passes: call next() to pass control to the route handler
//
// This pattern means auth logic lives in one place, not duplicated
// across every protected route.

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  // JWTs travel in the Authorization header as: "Bearer <token>"
  // We split on the space and take index [1] to get just the token
  const token = req.headers.authorization?.split(' ')[1]

  if (!token) {
    res.status(401).json({ success: false, error: 'No token provided' })
    return
  }

  try {
    // jwt.verify does two things simultaneously:
    // 1. Checks the signature — was this token signed with our JWT_SECRET?
    //    If someone tampered with the token, the signature won't match.
    // 2. Checks expiry — has the token's exp timestamp passed?
    // If either check fails, it throws an error caught below.
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string }

    // Attach userId to the request object so route handlers can use it
    // without needing to re-parse the token themselves
    req.userId = payload.userId

    next() // auth passed — continue to the route handler

  } catch {
    res.status(401).json({ success: false, error: 'Invalid or expired token' })
  }
}
