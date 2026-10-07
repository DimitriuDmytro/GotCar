import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { verifyToken } from '@/lib/jwt';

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

    const sortPhotos = (photos: any[]) =>
      (photos || []).sort(
        (a: any, b: any) => (b.isMain ? 1 : 0) - (a.isMain ? 1 : 0) || (a.order || 0) - (b.order || 0)
      );

    const items = (data || []).map((c: any) => {
      if (!c.listing) return null;
      return {
        ...c.listing,
        photos: sortPhotos(c.listing.photos),
      };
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
