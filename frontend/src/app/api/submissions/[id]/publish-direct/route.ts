import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = getSupabaseAdmin();
    const { data: sub, error: subError } = await supabase
      .from('VehicleSubmissionRequest')
      .select('*')
      .eq('id', params.id)
      .single();

    if (subError || !sub) {
      return NextResponse.json({ success: false, message: 'Заявку не знайдено.' }, { status: 404 });
    }

    const listingId = 'lst_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
    const now = new Date().toISOString();

    const listingData = {
      id: listingId,
      title: `${sub.brand} ${sub.model} ${sub.year}`.trim(),
      year: sub.year,
      mileage: sub.mileage || 0,
      priceUsd: sub.price || 0,
      priceUah: (sub.price || 0) * 41.5,
      priceEur: (sub.price || 0) * 0.92,
      bodyType: 'SEDAN',
      transmission: 'AUTOMATIC',
      fuelType: 'GASOLINE',
      driveType: 'FRONT',
      color: 'Чорний',
      city: sub.city || 'Київ',
      vin: sub.vin || null,
      vinVerified: Boolean(sub.vinVerified),
      status: 'PUBLISHED',
      isHotDeal: false,
      isNewArrival: true,
      description: sub.description || `Продаж ${sub.brand} ${sub.model} ${sub.year}. Чудовий стан.`,
      createdAt: now,
      updatedAt: now,
    };

    const { data: listing, error: createError } = await supabase
      .from('Listing')
      .insert(listingData)
      .select()
      .single();

    if (createError) throw createError;

    // Photos
    if (sub.photos) {
      let photosArr = [];
      try {
        photosArr = typeof sub.photos === 'string' ? JSON.parse(sub.photos) : sub.photos;
      } catch {
        photosArr = [];
      }
      if (Array.isArray(photosArr) && photosArr.length > 0) {
        const photoRows = photosArr.map((url: string, idx: number) => ({
          id: 'photo_' + Math.random().toString(36).substring(2, 9) + idx,
          listingId,
          url,
          order: idx,
          isMain: idx === 0,
        }));
        await supabase.from('ListingPhoto').insert(photoRows);
      }
    }

    // Mark submission as PUBLISHED
    await supabase
      .from('VehicleSubmissionRequest')
      .update({ status: 'PUBLISHED', updatedAt: now })
      .eq('id', params.id);

    return NextResponse.json({ success: true, listing });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
