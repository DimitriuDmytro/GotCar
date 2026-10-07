import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'godcar_super_secret_jwt_key_2026_secure_key';
const JWT_EXPIRES_IN = '7d';

export function signToken(payload: { id: string; email: string; role: string }) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token: string): { id: string; email: string; role: string } | null {
  try {
    return jwt.verify(token, JWT_SECRET) as any;
  } catch {
    return null;
  }
}
