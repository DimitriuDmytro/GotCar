import { NextResponse } from 'next/server';

/**
 * Простий обмежувач у пам'яті процесу. На Vercel кожен інстанс рахує окремо, тому це
 * захист від випадкового спаму форм і перебору паролів, а не від розподіленої атаки.
 */
const hits = new Map<string, { count: number; resetAt: number }>();

export function clientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  return forwarded?.split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown';
}

export function rateLimit(req: Request, bucket: string, limit: number, windowMs: number): NextResponse | null {
  const now = Date.now();
  if (hits.size > 5000) {
    hits.forEach((value, key) => {
      if (value.resetAt <= now) hits.delete(key);
    });
  }

  const key = `${bucket}:${clientIp(req)}`;
  const entry = hits.get(key);
  if (!entry || entry.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }

  entry.count += 1;
  if (entry.count <= limit) return null;

  return NextResponse.json(
    { success: false, message: 'Забагато запитів. Спробуйте, будь ласка, за кілька хвилин.' },
    { status: 429, headers: { 'Retry-After': String(Math.ceil((entry.resetAt - now) / 1000)) } }
  );
}
