import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { verifyToken } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ success: true, comparisons: [] });
    }

    const decoded = verifyToken(authHeader.substring(7));
    if (!decoded) {
      return NextResponse.json({ success: true, comparisons: [] });
    }

    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from('Comparison')
      .select('*, listing:Listing(*, brand:Brand(*), model:Model(*), photos:ListingPhoto(*))')
      .eq('userId', decoded.id);

    return NextResponse.json({ success: true, comparisons: data || [] });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
