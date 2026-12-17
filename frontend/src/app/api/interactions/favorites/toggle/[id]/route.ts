import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { verifyToken } from '@/lib/jwt';
import { isSafeId, notFound } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ success: false, message: 'Необхідно авторизуватися.' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json({ success: false, message: 'Сесія недійсна.' }, { status: 401 });
    }

    const listingId = params.id;
    if (!isSafeId(listingId)) return notFound('Оголошення не знайдено.');
    const userId = decoded.id;
    const supabase = getSupabaseAdmin();

    // Check if listing exists
    const { data: listing } = await supabase
      .from('Listing')
      .select('id')
      .or(`id.eq.${listingId},slug.eq.${listingId}`)
      .maybeSingle();

    const realListingId = listing ? listing.id : listingId;

    // Check existing favorite
    const { data: existing } = await supabase
      .from('Favorite')
      .select('id')
      .eq('userId', userId)
      .eq('listingId', realListingId)
      .maybeSingle();

    if (existing) {
      await supabase
        .from('Favorite')
        .delete()
        .eq('id', existing.id);

      return NextResponse.json({
        success: true,
        isFavorite: false,
        message: 'Видалено з обраного',
      });
    } else {
      const id = 'fav_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
      const now = new Date().toISOString();

      await supabase
        .from('Favorite')
        .insert({
          id,
          userId,
          listingId: realListingId,
          createdAt: now,
        });

      return NextResponse.json({
        success: true,
        isFavorite: true,
        message: 'Додано до обраного',
      });
    }
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
