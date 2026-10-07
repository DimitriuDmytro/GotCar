import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { verifyToken } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ success: true, items: [], notifications: [] });
    }

    const decoded = verifyToken(authHeader.substring(7));
    if (!decoded) {
      return NextResponse.json({ success: true, items: [], notifications: [] });
    }

    const supabase = getSupabaseAdmin();
    const { data: notifications } = await supabase
      .from('Notification')
      .select('*')
      .eq('userId', decoded.id)
      .order('createdAt', { ascending: false });

    return NextResponse.json({
      success: true,
      items: notifications || [],
      notifications: notifications || [],
    });
  } catch (error: any) {
    return NextResponse.json({ success: true, items: [], notifications: [] });
  }
}
