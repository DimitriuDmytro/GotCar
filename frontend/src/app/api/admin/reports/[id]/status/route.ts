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

    const body = await req.json();
    const { status } = body;

    const { data: updated, error } = await supabase
      .from('Report')
      .update({ status })
      .eq('id', params.id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ success: true, report: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
