import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from './supabaseServer';
import { verifyToken } from './jwt';

export interface AuthUser {
  id: string;
  email: string;
  role: string;
}

/** Ідентифікатори оголошень і slug складаються лише з цих символів. */
const SAFE_ID = /^[\w-]{1,200}$/;

/**
 * `params.id` потрапляє у рядок фільтра PostgREST (`id.eq.X,slug.eq.X`), тому кома чи дужка
 * в ідентифікаторі змінили б сам запит.
 */
export function isSafeId(id: string | undefined | null): id is string {
  return typeof id === 'string' && SAFE_ID.test(id);
}

function bearerToken(req: Request): string | null {
  const header = req.headers.get('authorization');
  return header?.startsWith('Bearer ') ? header.substring(7) : null;
}

/** Повертає активного користувача або null. Роль і блокування читаються з бази, а не з токена. */
export async function getAuthUser(req: Request): Promise<AuthUser | null> {
  const token = bearerToken(req);
  if (!token) return null;
  const decoded = verifyToken(token);
  if (!decoded?.id) return null;

  const { data } = await getSupabaseAdmin()
    .from('User')
    .select('id, email, role, status')
    .eq('id', decoded.id)
    .maybeSingle();

  if (!data || data.status === 'BLOCKED') return null;
  return { id: data.id, email: data.email, role: data.role };
}

/**
 * Захист адмінських маршрутів.
 *
 *   const denied = await requireAdmin(req);
 *   if (denied) return denied;
 */
export async function requireAdmin(req: NextRequest | Request): Promise<NextResponse | null> {
  if (!bearerToken(req)) {
    return NextResponse.json({ success: false, message: 'Не авторизовано.' }, { status: 401 });
  }
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ success: false, message: 'Сесія недійсна.' }, { status: 401 });
  }
  if (user.role !== 'ADMIN') {
    return NextResponse.json({ success: false, message: 'Доступ заборонено.' }, { status: 403 });
  }
  return null;
}

export function notFound(message = 'Не знайдено.') {
  return NextResponse.json({ success: false, message }, { status: 404 });
}
