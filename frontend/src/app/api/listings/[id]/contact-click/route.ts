import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = getSupabaseAdmin();
    try {
      await supabase.rpc('increment_listing_views', { listing_id: params.id });
    } catch {}
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: true });
  }
}
