import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data: brands, error } = await supabase
      .from('Brand')
      .select('id, name, slug, logoUrl, isPopular, models:Model(id, name, slug)')
      .order('name');

    if (error) throw error;

    return NextResponse.json({ success: true, brands: brands || [] });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
