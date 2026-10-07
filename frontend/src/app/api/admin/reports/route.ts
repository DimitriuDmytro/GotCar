import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data: reports, error } = await supabase
      .from('ListingReport')
      .select('*')
      .order('createdAt', { ascending: false });

    if (error) {
      return NextResponse.json({ success: true, reports: [] });
    }

    return NextResponse.json({ success: true, reports: reports || [] });
  } catch (error: any) {
    return NextResponse.json({ success: true, reports: [] });
  }
}
