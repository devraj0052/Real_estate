import type { NextFunction, Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';
import type { AuthenticatedRole } from '../types/nestiva.ts';

export const BOOTSTRAP_SUPER_ADMIN_EMAIL = 'devrajchauhansvma@gmail.com';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  userRole?: AuthenticatedRole;
}

function extractBearer(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  return token || null;
}

export async function resolveDbUserRole(decoded: DecodedIdToken): Promise<AuthenticatedRole> {
  const email = (decoded.email || '').trim().toLowerCase();
  if (email === BOOTSTRAP_SUPER_ADMIN_EMAIL && decoded.email_verified === true) {
    return 'super_admin';
  }
  const existing = await db
    .select({ role: users.role })
    .from(users)
    .where(eq(users.uid, decoded.uid))
    .limit(1);

  const role = existing[0]?.role as AuthenticatedRole | undefined;
  if (role && ['buyer', 'seller', 'agent', 'admin', 'super_admin'].includes(role)) {
    return role;
  }
  return 'buyer';
}

export async function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const token = extractBearer(req);
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Missing authentication token' });
    return;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    req.userRole = await resolveDbUserRole(decoded);
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid or expired token' });
  }
}

export async function optionalAuth(
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const token = extractBearer(req);
  if (!token) {
    next();
    return;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    req.userRole = await resolveDbUserRole(decoded);
  } catch {
    // Public routes gracefully ignore malformed/expired optional tokens
  }
  next();
}

export function requireRole(...allowed: AuthenticatedRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user || !req.userRole) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    if (!allowed.includes(req.userRole)) {
      res.status(403).json({ error: 'Forbidden: Insufficient NESTIVA permissions' });
      return;
    }
    next();
  };
}
