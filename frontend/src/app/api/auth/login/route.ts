import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { signToken } from '@/lib/jwt';
import { rateLimit } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, 'login', 15, 15 * 60 * 1000);
  if (limited) return limited;

  try {
    const { email, password } = await req.json();
    const cleanEmail = email?.trim().toLowerCase();

    if (!cleanEmail || !password) {
      return NextResponse.json({ success: false, message: 'Введіть email та пароль.' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    const { data: user, error } = await supabase
      .from('User')
      .select('*, profile:UserProfile(*)')
      .eq('email', cleanEmail)
      .maybeSingle();

    if (error || !user) {
      return NextResponse.json({ success: false, message: 'Невірний email або пароль.' }, { status: 401 });
    }

    if (user.status === 'BLOCKED') {
      return NextResponse.json({ success: false, message: 'Ваш акаунт заблоковано адміністрацією.' }, { status: 403 });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return NextResponse.json({ success: false, message: 'Невірний email або пароль.' }, { status: 401 });
    }

    const token = signToken({ id: user.id, email: user.email, role: user.role });

    const userObj = {
      id: user.id,
      email: user.email,
      phone: user.phone,
      role: user.role,
      profile: Array.isArray(user.profile) ? user.profile[0] : user.profile,
    };

    return NextResponse.json({ success: true, token, user: userObj });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message || 'Помилка авторизації.' }, { status: 500 });
  }
}
