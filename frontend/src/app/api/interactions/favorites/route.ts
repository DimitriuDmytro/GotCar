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
      return NextResponse.json({ success: true, items: [], favorites: [] });
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json({ success: true, items: [], favorites: [] });
    }

    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from('Favorite')
      .select('*, listing:Listing(*, brand:Brand(*), model:Model(*), photos:ListingPhoto(*))')
      .eq('userId', decoded.id)
      .order('createdAt', { ascending: false });

    const items = (data || []).map((f: any) => {
      if (!f.listing || !PUBLIC_STATUSES.includes(f.listing.status)) return null;
      return toCarCard(f.listing);
    }).filter(Boolean);

    return NextResponse.json({
      success: true,
      items,
      favorites: items,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
