import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const DEMO_EMAIL = process.env.DEMO_EMAIL || 'founder@closeroom.app';
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'volopay2026';
const AUTH_SECRET = process.env.AUTH_SECRET || 'closeroom-local-dev-secret-change-in-prod';

export interface AuthUser {
  email: string;
  name: string;
  company: string;
}

export function getDemoCredentials() {
  return { email: DEMO_EMAIL, password: DEMO_PASSWORD };
}

export function verifyCredentials(email: string, password: string): AuthUser | null {
  if (
    email.trim().toLowerCase() === DEMO_EMAIL.toLowerCase() &&
    password === DEMO_PASSWORD
  ) {
    return {
      email: DEMO_EMAIL,
      name: 'Riya Sharma',
      company: 'Kinetix Ops Studio'
    };
  }
  return null;
}

export function signToken(user: AuthUser): string {
  const payload = Buffer.from(
    JSON.stringify({ ...user, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyToken(token: string): AuthUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8'));
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    return { email: parsed.email, name: parsed.name, company: parsed.company };
  } catch {
    return null;
  }
}

export function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === 'closeroom_token') return decodeURIComponent(v.join('='));
  }
  return null;
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractToken(req);
  const user = token ? verifyToken(token) : null;
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please log in.' });
    return;
  }
  (req as Request & { user: AuthUser }).user = user;
  next();
}

