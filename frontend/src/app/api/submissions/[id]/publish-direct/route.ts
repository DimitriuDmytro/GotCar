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

    const now = new Date().toISOString();
    const brandName = (sub.brand || '').trim();
    const modelName = (sub.model || '').trim();

    // 1. Check if a listing already exists for this submission to avoid duplicates
    let existingListingId: string | null = sub.createdListingId || null;
    if (existingListingId) {
      const { data: found } = await supabase
        .from('Listing')
        .select('*')
        .eq('id', existingListingId)
        .maybeSingle();
      if (!found) existingListingId = null;
    }

    if (!existingListingId && sub.vin && sub.vin.trim() !== '' && sub.vin !== 'UNKNOWN') {
      const { data: vinListing } = await supabase
        .from('Listing')
        .select('*')
        .eq('vin', sub.vin.trim().toUpperCase())
        .maybeSingle();
      if (vinListing) {
        existingListingId = vinListing.id;
      }
    }

    // Match or create Brand & Model
    let brandId: string = '';
    let modelId: string = '';

    const { data: matchedBrand } = await supabase
      .from('Brand')
      .select('id, name')
      .ilike('name', brandName)
      .maybeSingle();

    if (matchedBrand) {
      brandId = matchedBrand.id;
      const { data: matchedModel } = await supabase
        .from('Model')
        .select('id, name')
        .eq('brandId', matchedBrand.id)
        .ilike('name', modelName)
        .maybeSingle();
      if (matchedModel) {
        modelId = matchedModel.id;
      }
    }

    if (!brandId) {
      const bSlug = brandName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const bId = 'br_' + Math.random().toString(36).substring(2, 9);
      const { data: newB } = await supabase
        .from('Brand')
        .insert({ id: bId, name: brandName || 'Other', slug: bSlug || 'other', isPopular: false })
        .select('id')
        .single();
      brandId = newB?.id || bId;
    }

    if (!modelId) {
      const mSlug = modelName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const mId = 'md_' + Math.random().toString(36).substring(2, 9);
      const { data: newM } = await supabase
        .from('Model')
        .insert({ id: mId, brandId, name: modelName || 'Other', slug: mSlug || 'other' })
        .select('id')
        .single();
      modelId = newM?.id || mId;
    }

    // Parse specs & vinData
    let specs: any = {};
    if (typeof sub.specs === 'string') {
      try { specs = JSON.parse(sub.specs); } catch {}
    } else if (sub.specs && typeof sub.specs === 'object') {
      specs = sub.specs;
    }

    let vinData: any = {};
    if (typeof sub.vinData === 'string') {
      try { vinData = JSON.parse(sub.vinData); } catch {}
    } else if (sub.vinData && typeof sub.vinData === 'object') {
      vinData = sub.vinData;
    }

    const priceUsd = Math.round(Number(sub.price) || 0);
    const priceUah = Math.round(priceUsd * 41.5);

    // If an existing listing was found, update it instead of creating a duplicate!
    if (existingListingId) {
      const updateData = {
        title: `${brandName} ${modelName} ${sub.year}`.trim(),
        brandId,
        modelId,
        year: Number(sub.year),
        priceUsd,
        priceUah,
        mileage: Math.round(Number(sub.mileage) || 0),
        status: 'PUBLISHED',
        updatedAt: now,
      };

      const { data: updatedListing, error: updateError } = await supabase
        .from('Listing')
        .update(updateData)
        .eq('id', existingListingId)
        .select()
        .single();

      if (updateError) throw updateError;

      // Link submission
      await supabase
        .from('VehicleSubmissionRequest')
        .update({ status: 'PUBLISHED', createdListingId: existingListingId, updatedAt: now })
        .eq('id', params.id);

      return NextResponse.json({ success: true, listing: updatedListing, updatedExisting: true });
    }

    // Otherwise create brand new listing
    const listingId = 'lst_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
    const randSuffix = Math.random().toString(36).substring(2, 7);
    const slug = `${brandName}-${modelName}-${sub.year}-${randSuffix}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const listingData = {
      id: listingId,
      slug,
      title: `${brandName} ${modelName} ${sub.year}`.trim(),
      brandId,
      modelId,
      year: Number(sub.year),
      priceUsd,
      priceUah,
      isPriceNegotiable: false,
      mileage: Math.round(Number(sub.mileage) || 0),
      bodyType: specs.bodyType || vinData.specs?.bodyType || 'SUV',
      fuelType: specs.fuelType || vinData.specs?.fuelType || 'Бензин',
      engineVolume: String(specs.engineVolume || vinData.specs?.engineVolume || '3.0'),
      enginePower: Number(specs.enginePower || vinData.specs?.enginePower) || null,
      gearbox: specs.gearbox || specs.transmission || vinData.specs?.transmission || 'Автомат',
      driveType: specs.driveType || vinData.specs?.driveType || 'Повний',
      color: specs.color || sub.color || 'Чорний',
      city: sub.city || 'Чернівці',
      region: (specs.region && specs.region.trim()) || (sub.region && sub.region.trim()) || 'Київська обл.',
      vin: String(sub.vin || 'UNKNOWN').trim().toUpperCase(),
      vinVerified: Boolean(sub.vinVerified),
      vinData: sub.vinData || null,
      description: sub.description || `Продаж ${brandName} ${modelName} ${sub.year}. Чудовий стан.`,
      status: 'PUBLISHED',
      isFeatured: true,
      isHot: false,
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
    let photosArr: string[] = [];
    if (typeof sub.photos === 'string') {
      try {
        photosArr = JSON.parse(sub.photos);
      } catch {
        photosArr = [];
      }
    } else if (Array.isArray(sub.photos)) {
      photosArr = sub.photos;
    }

    if (Array.isArray(photosArr) && photosArr.length > 0) {
      const photoRows = photosArr.map((url: string, idx: number) => ({
        id: 'photo_' + Math.random().toString(36).substring(2, 9) + idx,
        listingId,
        url,
        order: idx,
        isMain: idx === 0,
        createdAt: now,
      }));
      await supabase.from('ListingPhoto').insert(photoRows);
    }

    // Mark submission as PUBLISHED with createdListingId linked
    await supabase
      .from('VehicleSubmissionRequest')
      .update({ status: 'PUBLISHED', createdListingId: listingId, updatedAt: now })
      .eq('id', params.id);

    return NextResponse.json({ success: true, listing });
  } catch (error: any) {
    console.error('Error publishing submission directly:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
