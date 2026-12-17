import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser, isSafeId } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

/**
 * Рахує унікальний перегляд: один на акаунт або на відвідувача для кожного авто.
 * Окремо від GET, щоб пошукові роботи й попереднє завантаження сторінок не накручували лічильник.
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    if (!isSafeId(params.id)) return NextResponse.json({ success: true });

    const supabase = getSupabaseAdmin();
    const user = await getAuthUser(req);
    if (user?.role === 'ADMIN') return NextResponse.json({ success: true });

    const visitorId = req.headers.get('x-visitor-id')?.slice(0, 80);
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim();
    const guest = visitorId || ip;
    if (!user && !guest) return NextResponse.json({ success: true });

    const { data: listing } = await supabase
      .from('Listing')
      .select('id, viewsCount')
      .eq('id', params.id)
      .maybeSingle();
    if (!listing) return NextResponse.json({ success: true });

    let seen = supabase.from('ListingView').select('id').eq('listingId', listing.id);
    seen = user ? seen.eq('userId', user.id) : seen.eq('ipAddress', guest!).is('userId', null);
    const { data: existing } = await seen.limit(1);
    if (existing?.length) return NextResponse.json({ success: true });

    const { error } = await supabase.from('ListingView').insert({
      id: 'view_' + crypto.randomUUID(),
      listingId: listing.id,
      userId: user?.id || null,
      ipAddress: guest || null,
      userAgent: req.headers.get('user-agent')?.slice(0, 300) || null,
      createdAt: new Date().toISOString(),
    });
    if (!error) {
      await supabase
        .from('Listing')
        .update({ viewsCount: (listing.viewsCount || 0) + 1 })
        .eq('id', listing.id);
    }
  } catch (err) {
    console.error('view counter failed', err);
  }
  return NextResponse.json({ success: true });
}
