import { revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { getStandardSeriesName, findBestMatchingModel } from '@/lib/brandModelNormalizer';
import { getAuthUser, requireAdmin } from '@/lib/auth';
import { getUsdRate } from '@/lib/settings';

const PUBLIC_STATUSES = ['AVAILABLE', 'PUBLISHED', 'RESERVED', 'SOLD', 'ARCHIVED'];

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const supabase = getSupabaseAdmin();
    const { searchParams } = new URL(req.url);

    // Filters matching catalog query params
    const brandParam = searchParams.get('brand');
    const modelParam = searchParams.get('model');
    const minPrice = searchParams.get('priceFrom') || searchParams.get('minPrice');
    const maxPrice = searchParams.get('priceTo') || searchParams.get('maxPrice');
    const minYear = searchParams.get('yearFrom') || searchParams.get('minYear');
    const maxYear = searchParams.get('yearTo') || searchParams.get('maxYear');
    const mileageTo = searchParams.get('mileageTo') || searchParams.get('maxMileage');
    const bodyType = searchParams.get('bodyType');
    const fuelType = searchParams.get('fuelType');
    const gearbox = searchParams.get('gearbox') || searchParams.get('transmission');
    const driveType = searchParams.get('driveType');
    const city = searchParams.get('city');
    const sort = searchParams.get('sort');
    const isHot = searchParams.get('isHot');
    const isNewArrival = searchParams.get('isNewArrival') || searchParams.get('isFeatured');

    const limit = Math.min(Math.max(Math.floor(Number(searchParams.get('limit'))) || 24, 1), 500);
    const page = Math.max(Math.floor(Number(searchParams.get('page'))) || 1, 1);
    const offset = (page - 1) * limit;

    const status = searchParams.get('status');
    const search = searchParams.get('search');

    const currentUser = await getAuthUser(req);
    const isAdmin = currentUser?.role === 'ADMIN';

    let query = supabase
      .from('Listing')
      .select('*, brand:Brand(*), model:Model(*), photos:ListingPhoto(*)', { count: 'exact' });

    if (status && status !== 'ALL') {
      if (status === 'AVAILABLE') {
        query = query.in('status', ['AVAILABLE', 'PUBLISHED']);
      } else if (status === 'SOLD') {
        query = query.in('status', ['SOLD', 'ARCHIVED']);
      } else if (isAdmin || PUBLIC_STATUSES.includes(status)) {
        query = query.eq('status', status);
      } else {
        // Чернетки й приховані оголошення бачить лише адміністратор.
        return NextResponse.json({ success: false, message: 'Доступ заборонено.' }, { status: 403 });
      }
    } else if (status === 'ALL') {
      query = query.not('status', 'in', '("DRAFT","HIDDEN")');
    } else if (!status) {
      // Default view in public catalog: in-stock, reserved, and sold cars
      query = query.in('status', ['PUBLISHED', 'AVAILABLE', 'RESERVED', 'SOLD']);
    }

    // Resolve Brand filter (can be slug like 'bmw', name like 'BMW', or ID like 'brand_bmw')
    let resolvedBrandId: string | null = null;
    let resolvedBrandName: string = '';

    if (brandParam) {
      if (brandParam.startsWith('brand_')) {
        resolvedBrandId = brandParam;
        query = query.eq('brandId', brandParam);
        const { data: bRec } = await supabase.from('Brand').select('name').eq('id', brandParam).maybeSingle();
        if (bRec?.name) resolvedBrandName = bRec.name;
      } else {
        const cleanBrand = brandParam.replace(/[,()*%"\\]/g, ' ').trim().toLowerCase();
        const { data: bRecord } = await supabase
          .from('Brand')
          .select('id, name')
          .or(`slug.ilike.${cleanBrand},name.ilike.${cleanBrand}`)
          .limit(1)
          .maybeSingle();

        if (bRecord) {
          resolvedBrandId = bRecord.id;
          resolvedBrandName = bRecord.name;
          query = query.eq('brandId', bRecord.id);
        } else {
          // Explicitly filter to non-existent ID so 0 results are returned instead of all
          query = query.eq('brandId', 'nonexistent_brand');
        }
      }
    }

    // Resolve Model filter (can be slug like '3-series' or '328i', name like '3 Series', or ID)
    if (modelParam) {
      if (modelParam.startsWith('mod_') || modelParam.startsWith('model_') || modelParam.startsWith('md_')) {
        query = query.eq('modelId', modelParam);
      } else {
        const cleanModel = modelParam.trim().toLowerCase();

        // Load models for this brand (if brand filtered) or globally
        let mQuery = supabase.from('Model').select('id, name, slug, brandId');
        if (resolvedBrandId) {
          mQuery = mQuery.eq('brandId', resolvedBrandId);
        }
        const { data: brandModels } = await mQuery;

        const allModels = brandModels || [];

        // 1. Direct match by slug or name
        let targetModel: any = allModels.find(
          (m: any) => m.slug.toLowerCase() === cleanModel || m.name.toLowerCase() === cleanModel
        );

        // 2. If not found directly, try series mapping (e.g. '328i' -> '3 Series')
        if (!targetModel) {
          const seriesName = getStandardSeriesName(resolvedBrandName || cleanModel, cleanModel);
          if (seriesName) {
            targetModel = allModels.find(
              (m: any) =>
                m.name.toLowerCase() === seriesName.toLowerCase() ||
                m.slug.toLowerCase() === seriesName.toLowerCase().replace(/[^a-z0-9]+/g, '-')
            );
          }
        }

        // 3. Fallback fuzzy search if still not found
        if (!targetModel) {
          targetModel = findBestMatchingModel(resolvedBrandName || '', cleanModel, allModels) || undefined;
        }

        if (targetModel) {
          // Collect targetModel.id plus any related submodel IDs that belong to the same series
          const matchedModelIds = [targetModel.id];

          for (const m of allModels) {
            if (m.id !== targetModel.id) {
              const mappedSeries = getStandardSeriesName(resolvedBrandName || targetModel.name, m.name);
              if (mappedSeries && mappedSeries.toLowerCase() === targetModel.name.toLowerCase()) {
                matchedModelIds.push(m.id);
              }
            }
          }

          if (matchedModelIds.length === 1) {
            query = query.eq('modelId', targetModel.id);
          } else {
            query = query.in('modelId', matchedModelIds);
          }
        } else {
          query = query.eq('modelId', 'nonexistent_model');
        }
      }
    }

    if (bodyType) query = query.ilike('bodyType', `%${bodyType}%`);
    if (fuelType) query = query.ilike('fuelType', `%${fuelType}%`);
    if (gearbox) query = query.ilike('gearbox', `%${gearbox}%`);
    if (driveType) query = query.ilike('driveType', `%${driveType}%`);
    if (city) query = query.ilike('city', `%${city}%`);

    if (minPrice) query = query.gte('priceUsd', Number(minPrice));
    if (maxPrice) query = query.lte('priceUsd', Number(maxPrice));
    if (minYear) query = query.gte('year', Number(minYear));
    if (maxYear) query = query.lte('year', Number(maxYear));
    if (mileageTo) query = query.lte('mileage', Number(mileageTo));

    if (isHot === 'true') query = query.eq('isHot', true);
    if (isNewArrival === 'true') query = query.eq('isFeatured', true);

    // Sorting
    if (sort === 'cheapest' || sort === 'price_asc') {
      query = query.order('priceUsd', { ascending: true, nullsFirst: false });
    } else if (sort === 'most_expensive' || sort === 'price_desc') {
      query = query.order('priceUsd', { ascending: false, nullsFirst: false });
    } else if (sort === 'mileage_asc') {
      query = query.order('mileage', { ascending: true, nullsFirst: false });
    } else if (sort === 'mileage_desc') {
      query = query.order('mileage', { ascending: false, nullsFirst: false });
    } else if (sort === 'year_desc') {
      query = query.order('year', { ascending: false });
    } else if (sort === 'year_asc') {
      query = query.order('year', { ascending: true });
    } else {
      query = query.order('createdAt', { ascending: false });
    }

    let listings: any[] = [];
    let total = 0;

    if (search && search.trim()) {
      const { data: allRows, error: searchErr } = await query;
      if (searchErr) throw searchErr;

      const cyrillicAliases: Record<string, string> = {
        'бмв': 'bmw',
        'мерседес': 'mercedes',
        'мерс': 'mercedes',
        'ауді': 'audi',
        'ауди': 'audi',
        'фольксваген': 'volkswagen',
        'вольксваген': 'volkswagen',
        'тойота': 'toyota',
        'лексус': 'lexus',
        'шкода': 'skoda škoda',
        'skoda': 'skoda škoda',
        'мазда': 'mazda',
        'тесла': 'tesla',
        'хюндай': 'hyundai',
        'хундай': 'hyundai',
        'порше': 'porsche',
        'форд': 'ford',
        'хонда': 'honda',
        'ніссан': 'nissan',
        'ниссан': 'nissan',
        'рено': 'renault',
        'пежо': 'peugeot',
        'кіа': 'kia',
        'киа': 'kia',
        'вольво': 'volvo',
        'ленд': 'land',
        'ровер': 'rover',
        'серія': 'series',
        'серії': 'series',
        'клас': 'class',
      };

      const normalizedQuery = search
        .trim()
        .toLowerCase()
        .replace(/(\d)\s*(серія|серії|series)/g, '$1-series');

      const rawTokens = normalizedQuery
        .split(/\s+/)
        .filter(Boolean);

      const filteredRows = (allRows || []).filter((item: any) => {
        const bName = item.brand?.name || '';
        const mName = item.model?.name || '';
        const seriesName = getStandardSeriesName(bName, mName || item.title || '') || '';
        const seriesSlug = seriesName.toLowerCase().replace(/\s+/g, '-');
        const searchableText = [
          item.title,
          bName,
          item.brand?.slug,
          mName,
          item.model?.slug,
          seriesName,
          seriesSlug,
          item.year,
          item.city,
          item.region,
          item.vin,
          item.bodyType,
          item.fuelType,
          item.gearbox,
          item.driveType,
          item.color,
          item.description,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        return rawTokens.every((token) => {
          if (token.length === 1) {
            // Single character/digit must match start of a word in title/model/series
            const coreText = `${item.title || ''} ${bName} ${mName} ${seriesName}`.toLowerCase();
            const regex = new RegExp(`(^|[\\s\\-])${token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i');
            return regex.test(coreText);
          }
          if (searchableText.includes(token)) return true;
          const mapped = cyrillicAliases[token];
          if (mapped) {
            return mapped.split(' ').some((alias) => searchableText.includes(alias));
          }
          return false;
        });
      });

      total = filteredRows.length;
      listings = filteredRows.slice(offset, offset + limit);
    } else {
      const { data: pagedRows, count, error } = await query.range(offset, offset + limit - 1);
      if (error) throw error;
      listings = pagedRows || [];
      total = count || 0;
    }

    const totalPages = Math.ceil(total / limit) || 1;

    let userFavoriteIds = new Set<string>();
    if (currentUser) {
      const { data: favs } = await supabase.from('Favorite').select('listingId').eq('userId', currentUser.id);
      if (favs) userFavoriteIds = new Set(favs.map((f: any) => f.listingId));
    }

    // Compute actual favoritesCount for listings from Favorite table
    const listingIds = (listings || []).map((l: any) => l.id);
    const favCountMap = new Map<string, number>();
    if (listingIds.length > 0) {
      const { data: favRows } = await supabase.from('Favorite').select('listingId').in('listingId', listingIds);
      for (const row of favRows || []) {
        favCountMap.set(row.listingId, (favCountMap.get(row.listingId) || 0) + 1);
      }
    }

    // Load site public stats visibility settings
    const { data: siteSettings } = await supabase.from('SiteSettings').select('showViewsToPublic, showLikesToPublic').eq('id', 'default').maybeSingle();
    const showViews = isAdmin || Boolean(siteSettings?.showViewsToPublic);

    const sortPhotos = (photos: any[]) =>
      (photos || []).sort(
        (a: any, b: any) => (b.isMain ? 1 : 0) - (a.isMain ? 1 : 0) || (a.order || 0) - (b.order || 0)
      );

    const formattedListings = (listings || []).map((car: any) => {
      const isBoosted = Boolean(car.isBoostEnabled);
      const { boostLikes, contactClicksCount, telegramMessageId, ...publicFields } = car;
      return {
        ...(isAdmin ? car : publicFields),
        photos: sortPhotos(car.photos),
        viewsCount: showViews ? car.viewsCount : null,
        viewersNow: showViews && isBoosted && car.viewersNow > 0 ? car.viewersNow : null,
        favoritesCount: favCountMap.get(car.id) || 0,
        oldPriceUsd: isBoosted ? car.oldPriceUsd : null,
        badge: isBoosted ? car.badge : (car.isHot ? 'HOT_DEAL' : null),
        isHot: Boolean(car.isHot),
        isFavorite: userFavoriteIds.has(car.id),
      };
    });

    return NextResponse.json({
      success: true,
      listings: formattedListings,
      items: formattedListings,
      total,
      pagination: {
        total,
        totalPages,
        page,
        limit,
      },
      page,
      limit,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const denied = await requireAdmin(req);
    if (denied) return denied;

    const supabase = getSupabaseAdmin();
    const body = await req.json();

    const id = 'lst_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
    const now = new Date().toISOString();

    let brandId = body.brandId;
    let modelId = body.modelId;
    let brandName = body.brandName;
    let modelName = body.modelName;

    if (!brandName && brandId) {
      const { data: b } = await supabase.from('Brand').select('name').eq('id', brandId).maybeSingle();
      if (b) brandName = b.name;
    }
    if (!modelName && modelId) {
      const { data: m } = await supabase.from('Model').select('name').eq('id', modelId).maybeSingle();
      if (m) modelName = m.name;
    }

    // Auto-resolve modelId to standard series if not provided or only modelName was sent
    if (brandId && modelName && (!modelId || modelId === 'Other' || modelId === 'nonexistent_model')) {
      const { data: bModels } = await supabase.from('Model').select('id, name, slug').eq('brandId', brandId);
      const matched = findBestMatchingModel(brandName || '', modelName, bModels || []);
      if (matched) {
        modelId = matched.id;
      }
    }

    const title = body.title || `${brandName || ''} ${modelName || ''} ${body.year || ''}`.trim() || 'Автомобіль';
    const randSuffix = Math.random().toString(36).substring(2, 7);
    const slug = `${title}-${randSuffix}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

    const priceUsd = Number(body.priceUsd || body.price) || 0;
    const priceUah = Number(body.priceUah) || Math.round(priceUsd * (await getUsdRate()));

    const cleanRegion = (body.region && String(body.region).trim()) ? String(body.region).trim() : 'Київська обл.';
    const cleanCity = (body.city && String(body.city).trim()) ? String(body.city).trim() : 'Київ';
    const cleanVin = (body.vin && String(body.vin).trim()) ? String(body.vin).trim().toUpperCase() : 'UNKNOWN';

    const listingData: Record<string, any> = {
      id,
      slug,
      title,
      brandId,
      modelId,
      generationId: body.generationId || null,
      year: Number(body.year),
      month: body.month ? Number(body.month) : null,
      mileage: Number(body.mileage) || 0,
      priceUsd,
      priceUah,
      isPriceNegotiable: Boolean(body.isPriceNegotiable),
      bodyType: body.bodyType || 'Sedan',
      gearbox: body.gearbox || body.transmission || 'Автомат',
      gearsCount: Number(body.gearsCount) || null,
      fuelType: body.fuelType || 'Бензин',
      driveType: body.driveType || 'Повний',
      engineVolume: String(body.engineVolume || body.engineDisplacement || '2.0'),
      enginePower: Number(body.enginePower || body.enginePowerHp) || null,
      enginePowerKw: Number(body.enginePowerKw) || null,
      engineType: body.engineType || null,
      cylindersCount: Number(body.cylindersCount) || null,
      aspiration: body.aspiration || null,
      hybridType: body.hybridType || null,
      fuelConsumptionCity: Number(body.fuelConsumptionCity) || null,
      fuelConsumptionHighway: Number(body.fuelConsumptionHighway) || null,
      fuelConsumptionCombined: Number(body.fuelConsumptionCombined) || null,
      ecoStandard: body.ecoStandard || null,
      color: body.color || 'Чорний',
      city: cleanCity,
      region: cleanRegion,
      doorsCount: Number(body.doorsCount) || null,
      seatsCount: Number(body.seatsCount) || null,
      condition: body.condition || null,
      originCountry: body.originCountry || null,
      firstRegistrationCountry: body.firstRegistrationCountry || null,
      ownersCount: Number(body.ownersCount) || null,
      hasAccident: Boolean(body.hasAccident),
      accidentDescription: body.hasAccident ? (body.accidentDescription || null) : null,
      technicalCondition: body.technicalCondition || null,
      isCustomsCleared: body.isCustomsCleared !== undefined ? Boolean(body.isCustomsCleared) : true,
      hasServiceBook: Boolean(body.hasServiceBook),
      features: typeof body.features === 'string' ? body.features : (Array.isArray(body.features) ? JSON.stringify(body.features) : null),
      vin: cleanVin,
      vinVerified: Boolean(body.vinVerified),
      vinData: typeof body.vinData === 'string' ? body.vinData : (body.vinData ? JSON.stringify(body.vinData) : null),
      description: body.description || '',
      status: body.status || 'PUBLISHED',
      isHot: Boolean(body.isHot || body.isHotDeal),
      isFeatured: Boolean(body.isFeatured || body.isNewArrival),
      isBoostEnabled: Boolean(body.isBoostEnabled),
      badge: body.badge || null,
      oldPriceUsd: Number(body.oldPriceUsd) || null,
      boostLikes: Number(body.boostLikes) || 0,
      viewersNow: Number(body.viewersNow) || null,
      viewsCount: Number(body.viewsCount) || 0,
      discountUntil: body.discountUntil ? new Date(body.discountUntil).toISOString() : null,
      createdAt: now,
      updatedAt: now,
    };

    const { data: listing, error: listingError } = await supabase
      .from('Listing')
      .insert(listingData)
      .select()
      .single();

    if (listingError) throw listingError;

    // Photos
    if (body.photos && Array.isArray(body.photos) && body.photos.length > 0) {
      const photosData = body.photos.map((p: any, idx: number) => ({
        id: 'photo_' + Math.random().toString(36).substring(2, 9) + idx,
        listingId: id,
        url: typeof p === 'string' ? p : p.url,
        order: typeof p === 'object' && typeof p.order === 'number' ? p.order : idx,
        isMain: typeof p === 'object' && typeof p.isMain === 'boolean' ? p.isMain : idx === 0,
        createdAt: now,
      }));

      await supabase.from('ListingPhoto').insert(photosData);
    }

    // Auto-sync into VehicleSubmissionRequest so it immediately appears in CRM "4. Опубліковано"
    try {
      if (body.submissionId) {
        await supabase
          .from('VehicleSubmissionRequest')
          .update({
            status: 'PUBLISHED',
            createdListingId: id,
            updatedAt: now,
          })
          .eq('id', body.submissionId);
      } else {
        const photoUrls = Array.isArray(body.photos)
          ? body.photos.map((p: any) => (typeof p === 'string' ? p : p.url)).filter(Boolean)
          : [];

        const adminSubId = 'sub_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
        await supabase.from('VehicleSubmissionRequest').insert({
          id: adminSubId,
          brand: brandName || 'Автомобіль',
          model: modelName || '',
          year: Number(body.year) || 2020,
          mileage: Number(body.mileage) || 0,
          price: priceUsd,
          city: cleanCity,
          vin: cleanVin,
          vinVerified: Boolean(body.vinVerified),
          name: body.sellerName || 'Адміністратор GotCar',
          phone: body.sellerPhone || body.phone || '+380 99 491 42 88',
          contactMethod: 'PHONE',
          status: 'PUBLISHED',
          createdListingId: id,
          description: body.description || '',
          photos: JSON.stringify(photoUrls),
          specs: JSON.stringify({
            bodyType: body.bodyType,
            gearbox: body.gearbox || body.transmission,
            engineVolume: body.engineVolume,
            color: body.color,
            region: cleanRegion,
          }),
          adminNotes: body.adminNotes || 'Створено в адмін-панелі',
          createdAt: now,
          updatedAt: now,
        });
      }
    } catch (syncErr) {
      console.warn('Auto-sync submission warning:', syncErr);
    }

    revalidateTag('listings');
    return NextResponse.json({ success: true, listing });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
