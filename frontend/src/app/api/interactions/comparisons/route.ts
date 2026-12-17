import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { verifyToken } from '@/lib/jwt';
import { PUBLIC_STATUSES } from '@/lib/cars';
import { toCarCard } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ success: true, items: [], comparisons: [] });
    }

    const decoded = verifyToken(authHeader.substring(7));
    if (!decoded) {
      return NextResponse.json({ success: true, items: [], comparisons: [] });
    }

    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from('Comparison')
      .select('*, listing:Listing(*, brand:Brand(*), model:Model(*), photos:ListingPhoto(*))')
      .eq('userId', decoded.id)
      .order('createdAt', { ascending: false });

    const items = (data || []).map((c: any) => {
      if (!c.listing || !PUBLIC_STATUSES.includes(c.listing.status)) return null;
      return toCarCard(c.listing);
    }).filter(Boolean);

    return NextResponse.json({
      success: true,
      items,
      comparisons: items,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ success: true, message: 'Очищено' });
    }

    const decoded = verifyToken(authHeader.substring(7));
    if (!decoded) {
      return NextResponse.json({ success: true, message: 'Очищено' });
    }

    const supabase = getSupabaseAdmin();
    await supabase
      .from('Comparison')
      .delete()
      .eq('userId', decoded.id);

    return NextResponse.json({ success: true, message: 'Список порівняння очищено' });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
