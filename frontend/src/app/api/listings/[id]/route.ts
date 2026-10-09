import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { verifyToken } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

const pendingViewLocks = new Set<string>();

const allowedListingColumns = new Set([
  'slug', 'title', 'brandId', 'modelId', 'generationId', 'year', 'month',
  'priceUsd', 'priceUah', 'isPriceNegotiable', 'mileage', 'bodyType',
  'fuelType', 'engineVolume', 'enginePower', 'enginePowerKw', 'engineType',
  'cylindersCount', 'aspiration', 'hybridType', 'fuelConsumptionCity',
  'fuelConsumptionHighway', 'fuelConsumptionCombined', 'ecoStandard',
  'gearbox', 'gearsCount', 'driveType', 'color', 'city', 'region',
  'doorsCount', 'seatsCount', 'condition', 'originCountry',
  'firstRegistrationCountry', 'ownersCount', 'hasAccident',
  'accidentDescription', 'technicalCondition', 'isCustomsCleared',
  'hasServiceBook', 'features', 'vin', 'vinVerified', 'vinData',
  'description', 'status', 'isFeatured', 'isHot', 'isBoostEnabled',
  'badge', 'oldPriceUsd', 'discountUntil', 'boostLikes', 'viewersNow',
  'viewsCount', 'contactClicksCount', 'sharesCount', 'isTelegramPublished',
  'telegramPublishedAt', 'telegramMessageId', 'updatedAt'
]);

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const supabase = getSupabaseAdmin();
    const idOrSlug = params.id;

    let query = supabase
      .from('Listing')
      .select('*, brand:Brand(*), model:Model(*), photos:ListingPhoto(*), videos:ListingVideo(*)');

    query = query.or(`id.eq.${idOrSlug},slug.eq.${idOrSlug}`);

    const { data: listing, error } = await query.maybeSingle();

    if (error || !listing) {
      return NextResponse.json({ success: false, message: 'Оголошення не знайдено.' }, { status: 404 });
    }

    // Identify user if logged in
    let isAdmin = false;
    let currentUserId: string | null = null;
    const authHeader = req.headers.get('authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const decoded = verifyToken(authHeader.substring(7));
      if (decoded && decoded.id) {
        currentUserId = decoded.id;
        const { data: u } = await supabase.from('User').select('role').eq('id', decoded.id).maybeSingle();
        if (u?.role === 'ADMIN') isAdmin = true;
      }
    }

    // Identify visitor / IP
    const visitorId = req.headers.get('x-visitor-id');
    const forwardedFor = req.headers.get('x-forwarded-for');
    const realIp = req.headers.get('x-real-ip');
    const ipAddress = forwardedFor ? forwardedFor.split(',')[0].trim() : (realIp || null);
    const userAgent = req.headers.get('user-agent') || null;

    let currentViewsCount = listing.viewsCount || 0;

    // Concurrency lock for rapid requests / React StrictMode double invocations
    const viewerKey = currentUserId
      ? `user:${currentUserId}`
      : visitorId
      ? `vis:${visitorId}`
      : ipAddress
      ? `ip:${ipAddress}`
      : null;

    const lockKey = viewerKey ? `${listing.id}:${viewerKey}` : null;

    if (viewerKey && (!lockKey || !pendingViewLocks.has(lockKey))) {
      if (lockKey) {
        pendingViewLocks.add(lockKey);
        setTimeout(() => pendingViewLocks.delete(lockKey), 3000);
      }

      let isFirstTimeView = false;

      if (currentUserId) {
        // STRICT RULE: 1 account = 1 view per listing
        const { data: existingUserView } = await supabase
          .from('ListingView')
          .select('id')
          .eq('listingId', listing.id)
          .eq('userId', currentUserId)
          .maybeSingle();

        if (!existingUserView) {
          isFirstTimeView = true;
          const viewId = 'view_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
          await supabase.from('ListingView').insert({
            id: viewId,
            listingId: listing.id,
            userId: currentUserId,
            ipAddress: visitorId || ipAddress || null,
            userAgent,
            createdAt: new Date().toISOString(),
          });
        }
      } else {
        // Unauthenticated guest: Check by unique visitor ID or IP
        const guestIdentifier = visitorId || ipAddress;
        if (guestIdentifier) {
          const { data: existingGuestView } = await supabase
            .from('ListingView')
            .select('id')
            .eq('listingId', listing.id)
            .eq('ipAddress', guestIdentifier)
            .is('userId', null)
            .maybeSingle();

          if (!existingGuestView) {
            isFirstTimeView = true;
            const viewId = 'view_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
            await supabase.from('ListingView').insert({
              id: viewId,
              listingId: listing.id,
              userId: null,
              ipAddress: guestIdentifier,
              userAgent,
              createdAt: new Date().toISOString(),
            });
          }
        }
      }

      if (isFirstTimeView) {
        currentViewsCount += 1;
        await supabase
          .from('Listing')
          .update({ viewsCount: currentViewsCount })
          .eq('id', listing.id);
      }
    }

    // Likes & Favorites check
    let isLiked = false;
    let isFavorite = false;
    if (currentUserId) {
      const [likeRes, favRes] = await Promise.all([
        supabase.from('Like').select('id').eq('userId', currentUserId).eq('listingId', listing.id).maybeSingle(),
        supabase.from('Favorite').select('id').eq('userId', currentUserId).eq('listingId', listing.id).maybeSingle(),
      ]);
      isLiked = Boolean(likeRes.data);
      isFavorite = Boolean(favRes.data);
    }

    // Favorites count
    const { count: favoritesCount } = await supabase
      .from('Favorite')
      .select('*', { count: 'exact', head: true })
      .eq('listingId', listing.id);

    // Similar cars query
    let similarQuery = supabase
      .from('Listing')
      .select('*, brand:Brand(*), model:Model(*), photos:ListingPhoto(*)')
      .eq('status', 'PUBLISHED')
      .neq('id', listing.id)
      .limit(4)
      .order('createdAt', { ascending: false });

    if (listing.brandId) {
      similarQuery = similarQuery.or(`brandId.eq.${listing.brandId},bodyType.eq.${listing.bodyType}`);
    }
    const { data: similarListings } = await similarQuery;

    // Site settings for views/likes visibility
    const { data: siteSettings } = await supabase
      .from('SiteSettings')
      .select('showViewsToPublic, showLikesToPublic')
      .maybeSingle();

    const showViews = isAdmin || Boolean(siteSettings?.showViewsToPublic);
    const showLikes = isAdmin || Boolean(siteSettings?.showLikesToPublic);

    const isBoosted = Boolean(listing.isBoostEnabled);
    const dynamicViewers =
      isBoosted && listing.viewersNow !== null && listing.viewersNow !== undefined && listing.viewersNow > 0
        ? listing.viewersNow
        : null;

    const sortPhotos = (photos: any[]) =>
      (photos || []).sort(
        (a: any, b: any) => (b.isMain ? 1 : 0) - (a.isMain ? 1 : 0) || (a.order || 0) - (b.order || 0)
      );

    const formattedListing = {
      ...listing,
      photos: sortPhotos(listing.photos),
      viewsCount: showViews ? currentViewsCount : null,
      viewersNow: showViews ? dynamicViewers : null,
      likesCount: showLikes ? (listing.likesCount || 0) + (isBoosted ? (listing.boostLikes || 0) : 0) : null,
      favoritesCount: favoritesCount !== null && favoritesCount !== undefined ? favoritesCount : (listing.favoritesCount || 0),
      oldPriceUsd: isBoosted ? listing.oldPriceUsd : null,
      badge: isBoosted ? listing.badge : (listing.isHot ? 'HOT_DEAL' : null),
      isHot: Boolean(listing.isHot),
      isLiked,
      isFavorite,
      similarCars: (similarListings || []).map((s: any) => ({
        ...s,
        photos: sortPhotos(s.photos),
        viewsCount: showViews ? s.viewsCount : null,
        likesCount: showLikes ? (s.likesCount || 0) + (Boolean(s.isBoostEnabled) ? (s.boostLikes || 0) : 0) : null,
        favoritesCount: s.favoritesCount || 0,
        isHot: Boolean(s.isHot),
      })),
    };

    return NextResponse.json({ success: true, listing: formattedListing });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const supabase = getSupabaseAdmin();
    const body = await req.json();

    const photosPayload = body.photos;
    const videosPayload = body.videos;

    const sanitizedData: Record<string, any> = {};
    for (const [key, value] of Object.entries(body)) {
      if (allowedListingColumns.has(key)) {
        sanitizedData[key] = value;
      }
    }
    if ('region' in sanitizedData && (!sanitizedData.region || String(sanitizedData.region).trim() === '' || sanitizedData.region === 'null')) {
      sanitizedData.region = 'Київська обл.';
    }
    if ('vin' in sanitizedData && (!sanitizedData.vin || String(sanitizedData.vin).trim() === '' || sanitizedData.vin === 'null')) {
      sanitizedData.vin = 'UNKNOWN';
    }
    sanitizedData.updatedAt = new Date().toISOString();

    const { data: listing, error: updateError } = await supabase
      .from('Listing')
      .update(sanitizedData)
      .or(`id.eq.${params.id},slug.eq.${params.id}`)
      .select()
      .single();

    if (updateError) throw updateError;

    const realListingId = listing.id;

    // Update photos if provided
    if (photosPayload && Array.isArray(photosPayload)) {
      await supabase.from('ListingPhoto').delete().eq('listingId', realListingId);

      const photosToInsert = photosPayload.map((p: any, idx: number) => ({
        id: 'photo_' + Math.random().toString(36).substring(2, 9) + idx,
        listingId: realListingId,
        url: typeof p === 'string' ? p : p.url,
        order: typeof p === 'object' && p.order !== undefined ? p.order : idx,
        isMain: typeof p === 'object' && p.isMain !== undefined ? p.isMain : idx === 0,
        createdAt: new Date().toISOString(),
      }));

      if (photosToInsert.length > 0) {
        await supabase.from('ListingPhoto').insert(photosToInsert);
      }
    }

    // Update videos if provided
    if (videosPayload && Array.isArray(videosPayload)) {
      await supabase.from('ListingVideo').delete().eq('listingId', realListingId);

      const videosToInsert = videosPayload.map((v: any, idx: number) => ({
        id: 'vid_' + Math.random().toString(36).substring(2, 9) + idx,
        listingId: realListingId,
        url: typeof v === 'string' ? v : v.url,
        order: idx,
        createdAt: new Date().toISOString(),
      }));

      if (videosToInsert.length > 0) {
        await supabase.from('ListingVideo').insert(videosToInsert);
      }
    }

    // Return complete updated listing
    const { data: fullListing } = await supabase
      .from('Listing')
      .select('*, brand:Brand(*), model:Model(*), photos:ListingPhoto(*), videos:ListingVideo(*)')
      .eq('id', realListingId)
      .single();

    return NextResponse.json({ success: true, listing: fullListing || listing });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from('Listing')
      .delete()
      .or(`id.eq.${params.id},slug.eq.${params.id}`);

    if (error) throw error;
    return NextResponse.json({ success: true, message: 'Оголошення успішно видалено.' });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
