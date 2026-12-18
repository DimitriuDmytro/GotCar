import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { verifyToken } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ success: false, message: 'Не авторизовано.' }, { status: 401 });
    }

    const decoded = verifyToken(authHeader.substring(7));
    if (!decoded) {
      return NextResponse.json({ success: false, message: 'Сесія недійсна.' }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();
    const { data: adminUser } = await supabase
      .from('User')
      .select('role')
      .eq('id', decoded.id)
      .maybeSingle();

    if (!adminUser || adminUser.role !== 'ADMIN') {
      return NextResponse.json({ success: false, message: 'Доступ заборонено.' }, { status: 403 });
    }

    const targetUserId = params.id;
    // Інакше адміністратор одним кліком закриває собі доступ, і відновити його можна лише через базу.
    if (targetUserId === decoded.id) {
      return NextResponse.json({ success: false, message: 'Не можна заблокувати власний акаунт.' }, { status: 400 });
    }
    const { data: targetUser } = await supabase
      .from('User')
      .select('id, status')
      .eq('id', targetUserId)
      .maybeSingle();

    if (!targetUser) {
      return NextResponse.json({ success: false, message: 'Користувача не знайдено.' }, { status: 404 });
    }

    const nextStatus = targetUser.status === 'BLOCKED' ? 'ACTIVE' : 'BLOCKED';

    const { data: updated, error } = await supabase
      .from('User')
      .update({ status: nextStatus, updatedAt: new Date().toISOString() })
      .eq('id', targetUserId)
      .select('id, email, phone, role, status, updatedAt')
      .single();

    if (error) throw error;

    return NextResponse.json({
      success: true,
      status: nextStatus,
      user: updated,
      message: nextStatus === 'BLOCKED' ? 'Користувача заблоковано.' : 'Користувача розблоковано.',
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
