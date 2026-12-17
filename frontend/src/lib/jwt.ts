import { createHmac } from 'crypto';
import jwt from 'jsonwebtoken';

const JWT_EXPIRES_IN = '7d';

/**
 * Ключ підпису ніколи не зберігається в коді: будь-хто з доступом до репозиторію
 * зміг би підробити сесію адміністратора.
 *
 * Якщо JWT_SECRET не задано, ключ виводиться із серверного ключа Supabase,
 * який і так є секретом цього середовища.
 */
function getSecret(): string {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;

  const serverKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (serverKey) {
    return createHmac('sha256', serverKey).update('gotcar-session-v1').digest('hex');
  }

  throw new Error('JWT_SECRET is missing in server environment.');
}

export function signToken(payload: { id: string; email: string; role: string }) {
  return jwt.sign(payload, getSecret(), { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token: string): { id: string; email: string; role: string } | null {
  try {
    return jwt.verify(token, getSecret()) as any;
  } catch {
    return null;
  }
}
