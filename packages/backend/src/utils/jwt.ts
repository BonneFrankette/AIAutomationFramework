import jwt from 'jsonwebtoken';
import { AppError } from '../middleware/error-handler';

export interface JWTPayload {
  userId: string;
  email: string;
  role: string;
}

export function getJWTSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET not configured');
  }
  if (secret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long');
  }
  if (secret === 'your-secret-key-change-this-in-production') {
    throw new Error('Default JWT_SECRET detected. Change it immediately!');
  }
  return secret;
}

export function signToken(payload: JWTPayload, expiresIn?: string): string {
  return jwt.sign(payload, getJWTSecret(), {
    expiresIn: expiresIn || process.env.JWT_EXPIRES_IN || '7d',
  });
}

export function verifyToken(token: string): JWTPayload {
  try {
    return jwt.verify(token, getJWTSecret()) as JWTPayload;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new AppError(401, 'Token expired');
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new AppError(401, 'Invalid token');
    }
    throw error;
  }
}

export function getTokenExpiration(token: string): number | null {
  try {
    const decoded = jwt.decode(token) as { exp?: number };
    return decoded?.exp || null;
  } catch {
    return null;
  }
}
