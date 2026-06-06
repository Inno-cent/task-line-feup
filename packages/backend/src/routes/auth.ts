import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import db from "../db";
import type {
  LoginRequest,
  RegisterRequest,
  AuthResponse,
  ApiResponse,
} from "@tasklineup/shared";

const router = Router();

// ─── POST /auth/register ──────────────────────────────────────────────────────

router.post("/register", async (req: Request, res: Response) => {
  const { email, password, name } = req.body as RegisterRequest;

  if (!email || !password || !name) {
    res.status(400).json({
      success: false,
      error: "email, password and name are required",
    } satisfies ApiResponse<never>);
    return;
  }

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    res.status(409).json({
      success: false,
      error: "Email already in use",
    } satisfies ApiResponse<never>);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await db.user.create({
    data: { email, passwordHash, name },
  });

  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, {
    expiresIn: "30d",
  });

  res.status(201).json({
    success: true,
    data: { token, userId: user.id, name: user.name },
  } satisfies ApiResponse<AuthResponse>);
});

// ─── POST /auth/login ─────────────────────────────────────────────────────────

router.post("/login", async (req: Request, res: Response) => {
  const { email, password } = req.body as LoginRequest;

  if (!email || !password) {
    res.status(400).json({
      success: false,
      error: "email and password are required",
    } satisfies ApiResponse<never>);
    return;
  }

  const user = await db.user.findUnique({ where: { email } });

  if (!user) {
    res.status(401).json({
      success: false,
      error: "Invalid email or password",
    } satisfies ApiResponse<never>);
    return;
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    res.status(401).json({
      success: false,
      error: "Invalid email or password",
    } satisfies ApiResponse<never>);
    return;
  }

  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, {
    expiresIn: "30d",
  });

  res.json({
    success: true,
    data: { token, userId: user.id, name: user.name },
  } satisfies ApiResponse<AuthResponse>);
});

export default router;
