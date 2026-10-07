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
      return NextResponse.json({ success: false, message: 'Необхідно авторизуватися.' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json({ success: false, message: 'Сесія недійсна.' }, { status: 401 });
    }

    const listingId = params.id;
    const userId = decoded.id;
    const supabase = getSupabaseAdmin();

    // Check listing
    const { data: listing } = await supabase
      .from('Listing')
      .select('id, likesCount')
      .or(`id.eq.${listingId},slug.eq.${listingId}`)
      .maybeSingle();

    const realListingId = listing ? listing.id : listingId;
    let currentLikes = listing?.likesCount || 0;

    // Check existing like
    const { data: existing } = await supabase
      .from('Like')
      .select('id')
      .eq('userId', userId)
      .eq('listingId', realListingId)
      .maybeSingle();

    if (existing) {
      await supabase
        .from('Like')
        .delete()
        .eq('id', existing.id);

      currentLikes = Math.max(0, currentLikes - 1);
      await supabase
        .from('Listing')
        .update({ likesCount: currentLikes })
        .eq('id', realListingId);

      return NextResponse.json({
        success: true,
        isLiked: false,
        likesCount: currentLikes,
        message: 'Лайк скасовано',
      });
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

      currentLikes = currentLikes + 1;
      await supabase
        .from('Listing')
        .update({ likesCount: currentLikes })
        .eq('id', realListingId);

      return NextResponse.json({
        success: true,
        isLiked: true,
        likesCount: currentLikes,
        count: currentLikes,
        message: 'Лайк поставлено',
      });
    }
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
