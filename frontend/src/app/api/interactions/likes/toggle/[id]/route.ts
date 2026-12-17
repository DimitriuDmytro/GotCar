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

    // Check listing
    const { data: listing } = await supabase
      .from('Listing')
      .select('id, isBoostEnabled, boostLikes')
      .or(`id.eq.${listingId},slug.eq.${listingId}`)
      .maybeSingle();

    if (!listing) {
      return NextResponse.json({ success: false, message: 'Оголошення не знайдено.' }, { status: 404 });
    }

    const realListingId = listing.id;

    // Check existing like
    const { data: existing } = await supabase
      .from('Like')
      .select('id')
      .eq('userId', userId)
      .eq('listingId', realListingId)
      .maybeSingle();

    let isLiked = false;

    if (existing) {
      await supabase
        .from('Like')
        .delete()
        .eq('id', existing.id);
      isLiked = false;
    } else {
      const id = 'like_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
      const now = new Date().toISOString();

      await supabase
        .from('Like')
        .insert({
          id,
          userId,
          listingId: realListingId,
          createdAt: now,
        });
      isLiked = true;
    }

    const { count: totalLikes } = await supabase
      .from('Like')
      .select('*', { count: 'exact', head: true })
      .eq('listingId', realListingId);

    const boost = listing.isBoostEnabled ? (listing.boostLikes || 0) : 0;
    const currentLikes = (totalLikes || 0) + boost;

    return NextResponse.json({
      success: true,
      isLiked,
      likesCount: currentLikes,
      count: currentLikes,
      message: isLiked ? 'Лайк поставлено' : 'Лайк скасовано',
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
