import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { verifyToken } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

export async function POST(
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

    const { data, error } = await supabase
      .from('Listing')
      .update({ status: 'PUBLISHED', updatedAt: new Date().toISOString() })
      .or(`id.eq.${params.id},slug.eq.${params.id}`)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ success: true, listing: data });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
