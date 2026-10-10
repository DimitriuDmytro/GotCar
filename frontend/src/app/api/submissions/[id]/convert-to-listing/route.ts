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

    // Check if listing was already created for this submission
    let existingListingId: string | null = sub.createdListingId || null;
    if (existingListingId) {
      const { data: existingL } = await supabase
        .from('Listing')
        .select('id')
        .eq('id', existingListingId)
        .maybeSingle();
      if (!existingL) {
        existingListingId = null;
      }
    }

    // If no existingListingId, check if a listing with the same VIN already exists in the catalog
    if (!existingListingId && sub.vin && sub.vin.trim() !== '' && sub.vin !== 'UNKNOWN') {
      const { data: vinL } = await supabase
        .from('Listing')
        .select('id')
        .eq('vin', sub.vin.trim().toUpperCase())
        .maybeSingle();
      if (vinL) {
        existingListingId = vinL.id;
        // link it back to submission
        await supabase
          .from('VehicleSubmissionRequest')
          .update({ createdListingId: existingListingId })
          .eq('id', sub.id);
      }
    }

    const brandName = (sub.brand || '').trim();
    const modelName = (sub.model || '').trim();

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

    if (!brandId && brandName) {
      try {
        const bSlug = brandName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const bId = 'br_' + Math.random().toString(36).substring(2, 9);
        const { data: newB } = await supabase
          .from('Brand')
          .insert({ id: bId, name: brandName, slug: bSlug || 'brand', isPopular: false })
          .select('id')
          .single();
        if (newB?.id) brandId = newB.id;
      } catch {}
    }

    if (!modelId && modelName && brandId) {
      try {
        const mSlug = modelName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const mId = 'md_' + Math.random().toString(36).substring(2, 9);
        const { data: newM } = await supabase
          .from('Model')
          .insert({ id: mId, brandId, name: modelName, slug: mSlug || 'model' })
          .select('id')
          .single();
        if (newM?.id) modelId = newM.id;
      } catch {}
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

    // Features
    let featuresArr: string[] = [];
    if (typeof sub.features === 'string') {
      try {
        featuresArr = JSON.parse(sub.features);
      } catch {
        featuresArr = [];
      }
    } else if (Array.isArray(sub.features)) {
      featuresArr = sub.features;
    }

    return NextResponse.json({
      success: true,
      existingListingId,
      draft: {
        submissionId: sub.id,
        brandId,
        brandName,
        modelId,
        modelName,
        year: sub.year,
        mileage: sub.mileage,
        priceUsd: sub.price,
        city: sub.city,
        region: specs.region || sub.region || 'Чернівецька обл.',
        vin: sub.vin,
        color: specs.color || sub.color || 'Чорний',
        bodyType: specs.bodyType || vinData.specs?.bodyType || 'SUV',
        fuelType: specs.fuelType || vinData.specs?.fuelType || 'Бензин',
        engineType: specs.engineType || 'Рядний (I)',
        engineVolume: String(specs.engineVolume || vinData.specs?.engineVolume || '3.0'),
        enginePower: specs.enginePower || vinData.specs?.enginePower || '',
        enginePowerKw: specs.enginePowerKw || '',
        cylindersCount: specs.cylindersCount || (specs.fuelType === 'Електро' || vinData.specs?.fuelType === 'Електро' ? '0' : '4'),
        aspiration: specs.aspiration || (specs.fuelType === 'Електро' || vinData.specs?.fuelType === 'Електро' ? 'Немає' : 'Турбонаддув (Turbo)'),
        gearbox: specs.gearbox || specs.transmission || vinData.specs?.transmission || (specs.fuelType === 'Електро' || vinData.specs?.fuelType === 'Електро' ? 'Редуктор' : 'Автомат'),
        driveType: specs.driveType || vinData.specs?.driveType || 'Повний (AWD/4WD)',
        doorsCount: specs.doorsCount || '5',
        seatsCount: specs.seatsCount || '5',
        condition: specs.condition || 'Ідеальний',
        originCountry: specs.originCountry || 'США 🇺🇸',
        firstRegistrationCountry: specs.firstRegistrationCountry || 'Україна',
        ownersCount: specs.ownersCount || '1',
        hasAccident: Boolean(specs.hasAccident),
        accidentDescription: specs.accidentDescription || '',
        technicalCondition: specs.technicalCondition || 'Офіційне обслуговування',
        description: sub.description || '',
        photos: photosArr,
        features: featuresArr,
      },
    });
  } catch (error: any) {
    console.error('Error preparing listing draft:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
