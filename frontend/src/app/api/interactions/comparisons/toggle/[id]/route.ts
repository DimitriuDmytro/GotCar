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

    const { data: listing } = await supabase
      .from('Listing')
      .select('id')
      .or(`id.eq.${listingId},slug.eq.${listingId}`)
      .maybeSingle();

    const realListingId = listing ? listing.id : listingId;

    const { data: existing } = await supabase
      .from('Comparison')
      .select('id')
      .eq('userId', userId)
      .eq('listingId', realListingId)
      .maybeSingle();

    if (existing) {
      await supabase
        .from('Comparison')
        .delete()
        .eq('id', existing.id);

      return NextResponse.json({
        success: true,
        isCompared: false,
        message: 'Видалено з порівняння',
      });
    } else {
      const id = 'comp_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
      const now = new Date().toISOString();

      await supabase
        .from('Comparison')
        .insert({
          id,
          userId,
          listingId: realListingId,
          createdAt: now,
        });

      return NextResponse.json({
        success: true,
        isCompared: true,
        message: 'Додано до порівняння',
      });
    }
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
