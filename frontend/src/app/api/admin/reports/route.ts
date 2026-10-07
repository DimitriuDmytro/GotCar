import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { verifyToken } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const supabase = getSupabaseAdmin();
    const { data: reports, error } = await supabase
      .from('Report')
      .select('*, listing:Listing(id, title, priceUsd, photos:ListingPhoto(*)), user:User(id, email)')
      .order('createdAt', { ascending: false });

    if (error) {
      console.error('Error fetching reports:', error);
      return NextResponse.json({ success: true, reports: [] });
    }

    const formatted = (reports || []).map((r: any) => ({
      ...r,
      listing: r.listing ? {
        ...r.listing,
        photo: r.listing.photos?.[0]?.url || null,
      } : null,
    }));

    return NextResponse.json({ success: true, reports: formatted });
  } catch (error: any) {
    return NextResponse.json({ success: true, reports: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = getSupabaseAdmin();
    const body = await req.json();
    const { listingId, reason, comment, userId } = body;

    if (!listingId) {
      return NextResponse.json({ success: false, message: 'Оголошення обовʼязкове.' }, { status: 400 });
    }

    const id = 'rep_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
    const now = new Date().toISOString();

    const { data: created, error } = await supabase
      .from('Report')
      .insert({
        id,
        listingId,
        userId: userId || null,
        reason: reason || 'OTHER',
        comment: comment || '',
        status: 'PENDING',
        createdAt: now,
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ success: true, report: created });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
