import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const supabase = getSupabaseAdmin();
    const { searchParams } = new URL(req.url);
    const brand = searchParams.get('brand');
    const minPrice = searchParams.get('minPrice');
    const maxPrice = searchParams.get('maxPrice');
    const minYear = searchParams.get('minYear');
    const maxYear = searchParams.get('maxYear');
    const bodyType = searchParams.get('bodyType');
    const isHot = searchParams.get('isHot');
    const isNewArrival = searchParams.get('isNewArrival');
    const limit = Number(searchParams.get('limit')) || 24;
    const page = Number(searchParams.get('page')) || 1;
    const offset = (page - 1) * limit;

    let query = supabase
      .from('Listing')
      .select('*, brand:Brand(*), model:Model(*), photos:ListingPhoto(*)', { count: 'exact' })
      .eq('status', 'PUBLISHED');

    if (brand) query = query.eq('brand.slug', brand);
    if (bodyType) query = query.eq('bodyType', bodyType);
    if (minPrice) query = query.gte('priceUsd', Number(minPrice));
    if (maxPrice) query = query.lte('priceUsd', Number(maxPrice));
    if (minYear) query = query.gte('year', Number(minYear));
    if (maxYear) query = query.lte('year', Number(maxYear));
    if (isHot === 'true') query = query.eq('isHotDeal', true);
    if (isNewArrival === 'true') query = query.eq('isNewArrival', true);

    const { data: listings, count, error } = await query
      .order('createdAt', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    return NextResponse.json({
      success: true,
      listings: listings || [],
      total: count || 0,
      page,
      limit,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
