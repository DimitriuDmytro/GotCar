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

    const status = searchParams.get('status');
    const search = searchParams.get('search');

    let query = supabase
      .from('Listing')
      .select('*, brand:Brand(*), model:Model(*), photos:ListingPhoto(*)', { count: 'exact' });

    if (status && status !== 'ALL') {
      query = query.eq('status', status);
    } else if (!status) {
      query = query.eq('status', 'PUBLISHED');
    }

    if (brand) query = query.eq('brand.slug', brand);
    if (bodyType) query = query.eq('bodyType', bodyType);
    if (minPrice) query = query.gte('priceUsd', Number(minPrice));
    if (maxPrice) query = query.lte('priceUsd', Number(maxPrice));
    if (minYear) query = query.gte('year', Number(minYear));
    if (maxYear) query = query.lte('year', Number(maxYear));
    if (isHot === 'true') query = query.eq('isHotDeal', true);
    if (isNewArrival === 'true') query = query.eq('isNewArrival', true);

    if (search) {
      query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%,vin.ilike.%${search}%`);
    }

    const { data: listings, count, error } = await query
      .order('createdAt', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    return NextResponse.json({
      success: true,
      listings: listings || [],
      items: listings || [],
      total: count || 0,
      page,
      limit,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = getSupabaseAdmin();
    const body = await req.json();

    const id = 'lst_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
    const now = new Date().toISOString();

    const listingData = {
      id,
      title: body.title || `${body.brandId || ''} ${body.modelId || ''} ${body.year || ''}`.trim(),
      brandId: body.brandId,
      modelId: body.modelId,
      year: Number(body.year),
      mileage: Number(body.mileage) || 0,
      priceUsd: Number(body.priceUsd || body.price) || 0,
      priceUah: Number(body.priceUah) || (Number(body.priceUsd || body.price || 0) * 41.5),
      priceEur: Number(body.priceEur) || (Number(body.priceUsd || body.price || 0) * 0.92),
      bodyType: body.bodyType || 'SEDAN',
      transmission: body.transmission || 'AUTOMATIC',
      fuelType: body.fuelType || 'GASOLINE',
      driveType: body.driveType || 'FRONT',
      engineDisplacement: body.engineDisplacement ? Number(body.engineDisplacement) : null,
      enginePowerHp: body.enginePowerHp ? Number(body.enginePowerHp) : null,
      color: body.color || 'Чорний',
      city: body.city || 'Київ',
      vin: body.vin ? String(body.vin).trim().toUpperCase() : null,
      vinVerified: Boolean(body.vinVerified),
      status: body.status || 'PUBLISHED',
      isHotDeal: Boolean(body.isHotDeal),
      isNewArrival: Boolean(body.isNewArrival),
      description: body.description || null,
      options: body.options ? (typeof body.options === 'string' ? body.options : JSON.stringify(body.options)) : null,
      createdAt: now,
      updatedAt: now,
    };

    const { data: created, error } = await supabase.from('Listing').insert(listingData).select().single();
    if (error) throw error;

    // Handle photos if provided
    if (body.photos && Array.isArray(body.photos) && body.photos.length > 0) {
      const photosToInsert = body.photos.map((p: any, idx: number) => ({
        id: 'photo_' + Math.random().toString(36).substring(2, 9) + idx,
        listingId: id,
        url: typeof p === 'string' ? p : p.url,
        order: idx,
        isMain: idx === 0,
      }));
      await supabase.from('ListingPhoto').insert(photosToInsert);
    }

    return NextResponse.json({ success: true, listing: created });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

