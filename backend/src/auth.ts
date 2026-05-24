import { NextFunction, Request, Response } from 'express';
import { getUserByToken } from './seed';

declare module 'express-serve-static-core' {
  interface Request {
    userId?: string;
  }
}

const BEARER_RE = /^Bearer\s+(\S+)$/;

const extractToken = (header: string | undefined): string | null => {
  if (!header) return null;
  const match = BEARER_RE.exec(header);
  return match ? (match[1] ?? null) : null;
};

export const requireAuth = (req: Request, res: Response, next: NextFunction): void => {
  const token = extractToken(req.headers.authorization);
  if (!token) {
    res.status(401).json({ error: 'Missing or invalid Authorization header' });
    return;
  }
  const user = getUserByToken(token);
  if (!user) {
    res.status(401).json({ error: 'Missing or invalid Authorization header' });
    return;
  }
  req.userId = user.user_id;
  next();
};
