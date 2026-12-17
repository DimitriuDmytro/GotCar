import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { verifyToken } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ success: false, message: 'Не авторизовано.' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json({ success: false, message: 'Сесія недійсна або застаріла.' }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();
    const { data: user, error } = await supabase
      .from('User')
      .select('*, profile:UserProfile(*)')
      .eq('id', decoded.id)
      .maybeSingle();

    if (error || !user || user.status === 'BLOCKED') {
      return NextResponse.json({ success: false, message: 'Користувача не знайдено.' }, { status: 404 });
    }

    const userObj = {
      id: user.id,
      email: user.email,
      phone: user.phone,
      role: user.role,
      profile: Array.isArray(user.profile) ? user.profile[0] : user.profile,
    };

    return NextResponse.json({ success: true, user: userObj });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
