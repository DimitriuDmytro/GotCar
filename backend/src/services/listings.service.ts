import { prisma } from '../prisma.js';
import { NotificationService } from './notifications.service.js';
import { VinCheckService } from './vin.service.js';

export interface ListingFilterQuery {
  page?: number;
  limit?: number;
  sort?: string;
  search?: string;
  brand?: string;
  model?: string;
  priceFrom?: number;
  priceTo?: number;
  yearFrom?: number;
  yearTo?: number;
  mileageFrom?: number;
  mileageTo?: number;
  bodyType?: string;
  fuelType?: string;
  gearbox?: string;
  driveType?: string;
  city?: string;
  region?: string;
  status?: string;
  isFeatured?: boolean;
}

// In-memory locks to prevent race conditions (e.g. React StrictMode concurrent double-mounts)
const pendingViewLocks = new Set<string>();

export class ListingsService {
  static async getListings(
    filters: ListingFilterQuery,
    currentUser?: { id?: string; email?: string; role?: string } | string
  ) {
    const currentUserId = typeof currentUser === 'string' ? currentUser : currentUser?.id;
    const isAdmin = typeof currentUser === 'object' && currentUser?.role === 'ADMIN';

    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(filters.limit) || 20));
    const skip = (page - 1) * limit;

    const where: any = {};

    // Public catalog by default shows PUBLISHED, RESERVED, and SOLD listings with appropriate status badges.
    // Admin can pass status='ALL' to retrieve all listings including DRAFT and HIDDEN.
    if (filters.status && filters.status !== 'undefined') {
      const upperStatus = String(filters.status).toUpperCase();
      if (upperStatus !== 'ALL') {
        if (upperStatus === 'AVAILABLE') {
          where.status = 'PUBLISHED';
        } else {
          where.status = upperStatus;
        }
      }
    } else {
      where.status = { in: ['PUBLISHED', 'RESERVED', 'SOLD'] };
    }

    if (filters.isFeatured !== undefined) {
      where.isFeatured = Boolean(filters.isFeatured);
    }

    if (filters.search) {
      const q = filters.search.trim();
      where.OR = [
        { title: { contains: q } },
        { brand: { name: { contains: q } } },
        { model: { name: { contains: q } } },
        { vin: { contains: q } },
        { city: { contains: q } },
      ];
    }

    if (filters.brand) {
      where.brand = {
        OR: [{ slug: filters.brand.toLowerCase() }, { name: { equals: filters.brand } }, { id: filters.brand }],
      };
    }

    if (filters.model) {
      where.model = {
        OR: [{ slug: filters.model.toLowerCase() }, { name: { equals: filters.model } }, { id: filters.model }],
      };
    }

    if (filters.priceFrom || filters.priceTo) {
      where.priceUsd = {};
      if (filters.priceFrom) where.priceUsd.gte = Number(filters.priceFrom);
      if (filters.priceTo) where.priceUsd.lte = Number(filters.priceTo);
    }

    if (filters.yearFrom || filters.yearTo) {
      where.year = {};
      if (filters.yearFrom) where.year.gte = Number(filters.yearFrom);
      if (filters.yearTo) where.year.lte = Number(filters.yearTo);
    }

    if (filters.mileageFrom || filters.mileageTo) {
      where.mileage = {};
      if (filters.mileageFrom) where.mileage.gte = Number(filters.mileageFrom);
      if (filters.mileageTo) where.mileage.lte = Number(filters.mileageTo);
    }

    if (filters.bodyType) where.bodyType = filters.bodyType;
    if (filters.fuelType) where.fuelType = filters.fuelType;
    if (filters.gearbox) where.gearbox = filters.gearbox;
    if (filters.driveType) where.driveType = filters.driveType;
    if (filters.city) where.city = { contains: filters.city };
    if (filters.region) where.region = { contains: filters.region };

    // Sorting
    let orderBy: any = { createdAt: 'desc' };
    if (filters.sort === 'cheapest') orderBy = { priceUsd: 'asc' };
    else if (filters.sort === 'most_expensive') orderBy = { priceUsd: 'desc' };
    else if (filters.sort === 'mileage_asc') orderBy = { mileage: 'asc' };
    else if (filters.sort === 'mileage_desc') orderBy = { mileage: 'desc' };
    else if (filters.sort === 'year_desc') orderBy = { year: 'desc' };

    const [total, items] = await Promise.all([
      prisma.listing.count({ where }),
      prisma.listing.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          brand: true,
          model: true,
          photos: {
            orderBy: [{ isMain: 'desc' }, { order: 'asc' }],
          },
          _count: {
            select: { likes: true, favorites: true },
          },
        },
      }),
    ]);

    // Attach user favorite/like status if user is logged in
    let userFavorites = new Set<string>();
    let userLikes = new Set<string>();

    if (currentUserId) {
      const [favs, lks] = await Promise.all([
        prisma.favorite.findMany({
          where: { userId: currentUserId, listingId: { in: items.map((i) => i.id) } },
          select: { listingId: true },
        }),
        prisma.like.findMany({
          where: { userId: currentUserId, listingId: { in: items.map((i) => i.id) } },
          select: { listingId: true },
        }),
      ]);
      favs.forEach((f) => userFavorites.add(f.listingId));
      lks.forEach((l) => userLikes.add(l.listingId));
    }

    const siteSettings = await prisma.siteSettings.findFirst();
    const showViews = siteSettings?.showViewsToPublic ?? false;
    const showLikes = siteSettings?.showLikesToPublic ?? false;
    const canSeeViews = isAdmin || showViews;
    const canSeeLikes = isAdmin || showLikes;

    const enhancedItems = items.map((car) => {
      const isBoosted = Boolean(car.isBoostEnabled);
      const dynamicViewers =
        isBoosted && car.viewersNow !== null && car.viewersNow !== undefined && car.viewersNow > 0
          ? car.viewersNow
          : null;

      return {
        ...car,
        likesCount: canSeeLikes ? car._count.likes + (isBoosted ? (car.boostLikes || 0) : 0) : null,
        favoritesCount: car._count.favorites,
        viewsCount: canSeeViews ? car.viewsCount : null,
        viewersNow: canSeeViews ? dynamicViewers : null,
        oldPriceUsd: isBoosted ? car.oldPriceUsd : null,
        badge: isBoosted ? car.badge : null,
        isHot: isBoosted ? car.isHot : false,
        isLiked: userLikes.has(car.id),
        isFavorite: userFavorites.has(car.id),
      };
    });

    return {
      items: enhancedItems,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async getById(
    idOrSlug: string,
    currentUser?: { id?: string; email?: string; role?: string } | string,
    recordView = false,
    clientMeta?: { ipAddress?: string | null; userAgent?: string | null; visitorId?: string | null }
  ) {
    const currentUserId = typeof currentUser === 'string' ? currentUser : currentUser?.id;
    const isAdmin = typeof currentUser === 'object' && currentUser?.role === 'ADMIN';

    const listing = await prisma.listing.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: {
        brand: true,
        model: true,
        generation: true,
        photos: {
          orderBy: [{ isMain: 'desc' }, { order: 'asc' }],
        },
        videos: true,
        _count: {
          select: { likes: true, favorites: true },
        },
      },
    });

    if (!listing) {
      const err: any = new Error('Оголошення не знайдено.');
      err.isCustomUserFacing = true;
      err.statusCode = 404;
      throw err;
    }

    let currentViewsCount = listing.viewsCount;

    if (recordView) {
      let isFirstTimeView = false;
      const viewerId = currentUserId
        ? `user:${currentUserId}`
        : clientMeta?.visitorId
        ? `vis:${clientMeta.visitorId}`
        : clientMeta?.ipAddress
        ? `ip:${clientMeta.ipAddress}`
        : null;
      const lockKey = viewerId ? `${listing.id}:${viewerId}` : null;

      if (!lockKey || !pendingViewLocks.has(lockKey)) {
        if (lockKey) {
          pendingViewLocks.add(lockKey);
          setTimeout(() => pendingViewLocks.delete(lockKey), 3000);
        }

        if (currentUserId) {
          // Authenticated user: STRICT RULE: 1 account = 1 view per listing
          const existingUserView = await prisma.listingView.findFirst({
            where: {
              listingId: listing.id,
              userId: currentUserId,
            },
          });

          if (!existingUserView) {
            isFirstTimeView = true;
            await prisma.listingView.create({
              data: {
                listingId: listing.id,
                userId: currentUserId,
                ipAddress: clientMeta?.visitorId || clientMeta?.ipAddress || null,
                userAgent: clientMeta?.userAgent || null,
              },
            }).catch(() => {});
          }
        } else if (clientMeta?.visitorId || clientMeta?.ipAddress) {
          // Unauthenticated visitor: Check by unique visitor ID or IP
          const guestIdentifier = clientMeta?.visitorId || clientMeta?.ipAddress;
          const existingGuestView = await prisma.listingView.findFirst({
            where: {
              listingId: listing.id,
              ipAddress: guestIdentifier,
              userId: null,
            },
          });

          if (!existingGuestView) {
            isFirstTimeView = true;
            await prisma.listingView.create({
              data: {
                listingId: listing.id,
                ipAddress: guestIdentifier,
                userAgent: clientMeta?.userAgent || null,
              },
            }).catch(() => {});
          }
        }

        if (isFirstTimeView) {
          const updated = await prisma.listing.update({
            where: { id: listing.id },
            data: { viewsCount: { increment: 1 } },
            select: { viewsCount: true },
          });
          currentViewsCount = updated.viewsCount;
        }
      }
    }

    let isLiked = false;
    let isFavorite = false;
    if (currentUserId) {
      const [fav, lk] = await Promise.all([
        prisma.favorite.findUnique({
          where: { userId_listingId: { userId: currentUserId, listingId: listing.id } },
        }),
        prisma.like.findUnique({
          where: { userId_listingId: { userId: currentUserId, listingId: listing.id } },
        }),
      ]);
      isFavorite = !!fav;
      isLiked = !!lk;
    }

    // Similar cars algorithm (matching brand or bodyType, within price range)
    const similarCars = await prisma.listing.findMany({
      where: {
        id: { not: listing.id },
        status: 'PUBLISHED',
        OR: [
          { brandId: listing.brandId },
          { bodyType: listing.bodyType },
          {
            priceUsd: {
              gte: Math.round(listing.priceUsd * 0.75),
              lte: Math.round(listing.priceUsd * 1.25),
            },
          },
        ],
      },
      take: 4,
      orderBy: { createdAt: 'desc' },
      include: {
        brand: true,
        model: true,
        photos: {
          orderBy: [{ isMain: 'desc' }, { order: 'asc' }],
        },
        _count: { select: { likes: true, favorites: true } },
      },
    });

    const isBoosted = Boolean(listing.isBoostEnabled);
    const dynamicViewers =
      isBoosted && listing.viewersNow !== null && listing.viewersNow !== undefined && listing.viewersNow > 0
        ? listing.viewersNow
        : null;

    const siteSettings = await prisma.siteSettings.findFirst();
    const showViews = siteSettings?.showViewsToPublic ?? false;
    const showLikes = siteSettings?.showLikesToPublic ?? false;
    const canSeeViews = isAdmin || showViews;
    const canSeeLikes = isAdmin || showLikes;

    return {
      ...listing,
      likesCount: canSeeLikes ? listing._count.likes + (isBoosted ? (listing.boostLikes || 0) : 0) : null,
      viewsCount: canSeeViews ? currentViewsCount : null,
      favoritesCount: listing._count.favorites,
      viewersNow: canSeeViews ? dynamicViewers : null,
      oldPriceUsd: isBoosted ? listing.oldPriceUsd : null,
      badge: isBoosted ? listing.badge : null,
      isHot: isBoosted ? listing.isHot : false,
      isLiked,
      isFavorite,
      similarCars: similarCars.map((s) => ({
        ...s,
        viewsCount: canSeeViews ? s.viewsCount : null,
        likesCount: canSeeLikes ? s._count.likes + (Boolean(s.isBoostEnabled) ? (s.boostLikes || 0) : 0) : null,
        favoritesCount: s._count.favorites,
      })),
    };
  }

  static async incrementContactClick(id: string) {
    return prisma.listing.update({
      where: { id },
      data: { contactClicksCount: { increment: 1 } },
    });
  }

  static async incrementShare(id: string) {
    return prisma.listing.update({
      where: { id },
      data: { sharesCount: { increment: 1 } },
    });
  }

  // ADMIN OPERATIONS
  static async createListing(data: any, adminId: string) {
    if (!data.vin || !data.vin.trim()) {
      const err: any = new Error('VIN-код автомобіля обовʼязковий для створення оголошення.');
      err.isCustomUserFacing = true;
      err.statusCode = 400;
      throw err;
    }

    const vinValidation = VinCheckService.validateVin(data.vin);
    if (!vinValidation.valid || !vinValidation.cleanVin) {
      const err: any = new Error(vinValidation.error || 'Некоректний VIN-код.');
      err.isCustomUserFacing = true;
      err.statusCode = 400;
      throw err;
    }

    const cleanVin = vinValidation.cleanVin;
    const targetStatus = data.status || 'DRAFT';
    const isVerified = Boolean(data.vinVerified);

    if (targetStatus === 'PUBLISHED' && !isVerified) {
      const err: any = new Error(
        'Публікація неможлива: VIN-код автомобіля обовʼязково повинен бути верифікований адміністратором перед публікацією.'
      );
      err.isCustomUserFacing = true;
      err.statusCode = 400;
      throw err;
    }

    const siteSettings = await prisma.siteSettings.findFirst();
    const rate = siteSettings?.usdToUahRate || 41.5;
    const priceUsd = Number(data.priceUsd);
    const priceUah = data.priceUah ? Number(data.priceUah) : Math.round(priceUsd * rate);

    const brand = await prisma.brand.findUnique({ where: { id: data.brandId } });
    const model = await prisma.model.findUnique({ where: { id: data.modelId } });
    if (!brand || !model) {
      const err: any = new Error('Оберіть коректну марку та модель.');
      err.isCustomUserFacing = true;
      err.statusCode = 400;
      throw err;
    }

    const title = data.title || `${brand.name} ${model.name} ${data.year}`;
    const slugBase = `${brand.name}-${model.name}-${data.year}-${Date.now().toString(36)}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');

    const listing = await prisma.listing.create({
      data: {
        slug: slugBase,
        title,
        brandId: data.brandId,
        modelId: data.modelId,
        generationId: data.generationId || null,
        year: Number(data.year),
        month: data.month !== undefined && data.month !== null && data.month !== '' ? Number(data.month) : null,
        priceUsd,
        priceUah,
        isPriceNegotiable: data.isPriceNegotiable !== undefined ? Boolean(data.isPriceNegotiable) : true,
        mileage: Number(data.mileage),
        bodyType: data.bodyType || 'SUV',
        fuelType: data.fuelType || 'Бензин',
        engineVolume: String(data.engineVolume || '2.0'),
        enginePower: data.enginePower ? Number(data.enginePower) : null,
        enginePowerKw: data.enginePowerKw ? Number(data.enginePowerKw) : null,
        cylindersCount: data.cylindersCount ? Number(data.cylindersCount) : null,
        aspiration: data.aspiration || null,
        hybridType: data.hybridType || null,
        fuelConsumptionCity: data.fuelConsumptionCity ? Number(data.fuelConsumptionCity) : null,
        fuelConsumptionHighway: data.fuelConsumptionHighway ? Number(data.fuelConsumptionHighway) : null,
        fuelConsumptionCombined: data.fuelConsumptionCombined ? Number(data.fuelConsumptionCombined) : null,
        ecoStandard: data.ecoStandard || null,
        gearbox: data.gearbox || 'Автомат',
        gearsCount: data.gearsCount ? Number(data.gearsCount) : null,
        driveType: data.driveType || 'Повний',
        color: data.color || 'Не вказано',
        doorsCount: data.doorsCount ? Number(data.doorsCount) : null,
        seatsCount: data.seatsCount ? Number(data.seatsCount) : null,
        condition: data.condition || null,
        originCountry: data.originCountry || null,
        firstRegistrationCountry: data.firstRegistrationCountry || null,
        ownersCount: data.ownersCount ? Number(data.ownersCount) : null,
        hasAccident: Boolean(data.hasAccident),
        accidentDescription: data.accidentDescription || null,
        technicalCondition: data.technicalCondition || null,
        isCustomsCleared: data.isCustomsCleared !== undefined ? Boolean(data.isCustomsCleared) : true,
        hasServiceBook: Boolean(data.hasServiceBook),
        features: data.features ? (typeof data.features === 'string' ? data.features : JSON.stringify(data.features)) : null,
        city: data.city || 'Київ',
        region: data.region || 'Київська обл.',
        vin: cleanVin,
        vinVerified: isVerified,
        vinData: data.vinData ? (typeof data.vinData === 'string' ? data.vinData : JSON.stringify(data.vinData)) : null,
        description: data.description || '',
        status: targetStatus,
        isFeatured: Boolean(data.isFeatured),
        isHot: Boolean(data.isHot),
        isBoostEnabled: data.isBoostEnabled !== undefined ? Boolean(data.isBoostEnabled) : false,
        badge: data.badge || null,
        oldPriceUsd: data.oldPriceUsd ? Number(data.oldPriceUsd) : null,
        discountUntil: data.discountUntil ? new Date(data.discountUntil) : null,
        boostLikes: data.boostLikes ? Number(data.boostLikes) : 0,
        viewersNow: data.viewersNow ? Number(data.viewersNow) : null,
        viewsCount: data.viewsCount ? Number(data.viewsCount) : 0,
        photos: {
          create: (data.photos || []).map((p: any, idx: number) => ({
            url: typeof p === 'string' ? p : p.url,
            isMain: typeof p === 'object' ? Boolean(p.isMain) : idx === 0,
            order: typeof p === 'object' ? Number(p.order) || idx : idx,
          })),
        },
        videos: {
          create: (data.videos || [])
            .filter((v: any) => v && (typeof v === 'string' ? v.trim() : v.url))
            .map((v: any) => ({
              url: typeof v === 'string' ? v.trim() : v.url,
              title: typeof v === 'object' ? v.title : null,
            })),
        },
      },
      include: {
        brand: true,
        model: true,
        photos: true,
        videos: true,
      },
    });

    await prisma.adminLog.create({
      data: {
        adminId,
        action: 'ADMIN_CREATED_LISTING',
        entity: 'Listing',
        entityId: listing.id,
        metadata: JSON.stringify({ title: listing.title, priceUsd: listing.priceUsd }),
      },
    });

    // Check saved search notifications
    if (listing.status === 'PUBLISHED') {
      await NotificationService.checkMatchesForNewListing(listing);
    }

    return listing;
  }

  static async updateListing(id: string, data: any, adminId: string) {
    const existing = await prisma.listing.findUnique({
      where: { id },
      include: { photos: true },
    });

    if (!existing) {
      const err: any = new Error('Оголошення не знайдено.');
      err.isCustomUserFacing = true;
      err.statusCode = 404;
      throw err;
    }

    let cleanVin = existing.vin;
    if (data.vin !== undefined && data.vin !== null) {
      const vinValidation = VinCheckService.validateVin(data.vin);
      if (!vinValidation.valid || !vinValidation.cleanVin) {
        const err: any = new Error(vinValidation.error || 'Некоректний VIN-код.');
        err.isCustomUserFacing = true;
        err.statusCode = 400;
        throw err;
      }
      cleanVin = vinValidation.cleanVin;
    }

    const targetStatus = data.status !== undefined ? data.status : existing.status;
    const targetVerified = data.vinVerified !== undefined ? Boolean(data.vinVerified) : existing.vinVerified;

    if (targetStatus === 'PUBLISHED' && !targetVerified) {
      const err: any = new Error(
        'Публікація неможлива: VIN-код автомобіля обовʼязково повинен бути верифікований адміністратором перед публікацією.'
      );
      err.isCustomUserFacing = true;
      err.statusCode = 400;
      throw err;
    }

    const priceUsd = data.priceUsd !== undefined ? Number(data.priceUsd) : existing.priceUsd;
    let priceUah = existing.priceUah;
    if (data.priceUah !== undefined) {
      priceUah = Number(data.priceUah);
    } else if (data.priceUsd !== undefined && data.priceUsd !== existing.priceUsd) {
      const siteSettings = await prisma.siteSettings.findFirst();
      const rate = siteSettings?.usdToUahRate || 41.5;
      priceUah = Math.round(priceUsd * rate);
    }

    const updated = await prisma.listing.update({
      where: { id },
      data: {
        title: data.title !== undefined ? data.title : existing.title,
        brandId: data.brandId !== undefined ? data.brandId : existing.brandId,
        modelId: data.modelId !== undefined ? data.modelId : existing.modelId,
        year: data.year !== undefined ? Number(data.year) : existing.year,
        month: data.month !== undefined ? (data.month !== null && data.month !== '' ? Number(data.month) : null) : existing.month,
        priceUsd,
        priceUah,
        isPriceNegotiable: data.isPriceNegotiable !== undefined ? Boolean(data.isPriceNegotiable) : existing.isPriceNegotiable,
        mileage: data.mileage !== undefined ? Number(data.mileage) : existing.mileage,
        bodyType: data.bodyType !== undefined ? data.bodyType : existing.bodyType,
        fuelType: data.fuelType !== undefined ? data.fuelType : existing.fuelType,
        engineVolume: data.engineVolume !== undefined ? String(data.engineVolume) : existing.engineVolume,
        enginePower: data.enginePower !== undefined ? (data.enginePower ? Number(data.enginePower) : null) : existing.enginePower,
        enginePowerKw: data.enginePowerKw !== undefined ? (data.enginePowerKw ? Number(data.enginePowerKw) : null) : existing.enginePowerKw,
        cylindersCount: data.cylindersCount !== undefined ? (data.cylindersCount ? Number(data.cylindersCount) : null) : existing.cylindersCount,
        aspiration: data.aspiration !== undefined ? data.aspiration : existing.aspiration,
        hybridType: data.hybridType !== undefined ? data.hybridType : existing.hybridType,
        fuelConsumptionCity: data.fuelConsumptionCity !== undefined ? (data.fuelConsumptionCity ? Number(data.fuelConsumptionCity) : null) : existing.fuelConsumptionCity,
        fuelConsumptionHighway: data.fuelConsumptionHighway !== undefined ? (data.fuelConsumptionHighway ? Number(data.fuelConsumptionHighway) : null) : existing.fuelConsumptionHighway,
        fuelConsumptionCombined: data.fuelConsumptionCombined !== undefined ? (data.fuelConsumptionCombined ? Number(data.fuelConsumptionCombined) : null) : existing.fuelConsumptionCombined,
        ecoStandard: data.ecoStandard !== undefined ? data.ecoStandard : existing.ecoStandard,
        gearbox: data.gearbox !== undefined ? data.gearbox : existing.gearbox,
        gearsCount: data.gearsCount !== undefined ? (data.gearsCount ? Number(data.gearsCount) : null) : existing.gearsCount,
        driveType: data.driveType !== undefined ? data.driveType : existing.driveType,
        color: data.color !== undefined ? data.color : existing.color,
        doorsCount: data.doorsCount !== undefined ? (data.doorsCount ? Number(data.doorsCount) : null) : existing.doorsCount,
        seatsCount: data.seatsCount !== undefined ? (data.seatsCount ? Number(data.seatsCount) : null) : existing.seatsCount,
        condition: data.condition !== undefined ? data.condition : existing.condition,
        originCountry: data.originCountry !== undefined ? data.originCountry : existing.originCountry,
        firstRegistrationCountry: data.firstRegistrationCountry !== undefined ? data.firstRegistrationCountry : existing.firstRegistrationCountry,
        ownersCount: data.ownersCount !== undefined ? (data.ownersCount ? Number(data.ownersCount) : null) : existing.ownersCount,
        hasAccident: data.hasAccident !== undefined ? Boolean(data.hasAccident) : existing.hasAccident,
        accidentDescription: data.accidentDescription !== undefined ? data.accidentDescription : existing.accidentDescription,
        technicalCondition: data.technicalCondition !== undefined ? data.technicalCondition : existing.technicalCondition,
        isCustomsCleared: data.isCustomsCleared !== undefined ? Boolean(data.isCustomsCleared) : existing.isCustomsCleared,
        hasServiceBook: data.hasServiceBook !== undefined ? Boolean(data.hasServiceBook) : existing.hasServiceBook,
        features: data.features !== undefined ? (typeof data.features === 'string' ? data.features : JSON.stringify(data.features)) : existing.features,
        city: data.city !== undefined ? data.city : existing.city,
        region: data.region !== undefined ? data.region : existing.region,
        vin: cleanVin,
        vinVerified: targetVerified,
        vinData: data.vinData !== undefined ? (typeof data.vinData === 'string' ? data.vinData : JSON.stringify(data.vinData)) : existing.vinData,
        description: data.description !== undefined ? data.description : existing.description,
        status: targetStatus,
        isFeatured: data.isFeatured !== undefined ? Boolean(data.isFeatured) : existing.isFeatured,
        isHot: data.isHot !== undefined ? Boolean(data.isHot) : existing.isHot,
        isBoostEnabled:
          data.isBoostEnabled !== undefined ? Boolean(data.isBoostEnabled) : existing.isBoostEnabled,
        badge: data.badge !== undefined ? (data.badge || null) : existing.badge,
        oldPriceUsd:
          data.oldPriceUsd !== undefined
            ? data.oldPriceUsd
              ? Number(data.oldPriceUsd)
              : null
            : existing.oldPriceUsd,
        discountUntil:
          data.discountUntil !== undefined
            ? data.discountUntil
              ? new Date(data.discountUntil)
              : null
            : existing.discountUntil,
        boostLikes: data.boostLikes !== undefined ? Number(data.boostLikes) : existing.boostLikes,
        viewersNow:
          data.viewersNow !== undefined
            ? data.viewersNow
              ? Number(data.viewersNow)
              : null
            : existing.viewersNow,
        viewsCount: data.viewsCount !== undefined ? Number(data.viewsCount) : existing.viewsCount,
      },
      include: {
        brand: true,
        model: true,
        photos: true,
      },
    });

    // Check price drop alert
    if (priceUsd < existing.priceUsd) {
      await NotificationService.notifyPriceDrop(id, existing.priceUsd, priceUsd, updated.title);
    }

    if (data.photos && Array.isArray(data.photos)) {
      await prisma.listingPhoto.deleteMany({ where: { listingId: id } });
      if (data.photos.length > 0) {
        await prisma.listingPhoto.createMany({
          data: data.photos.map((p: any, idx: number) => ({
            listingId: id,
            url: typeof p === 'string' ? p : p.url,
            isMain: typeof p === 'object' ? Boolean(p.isMain) : idx === 0,
            order: typeof p === 'object' ? Number(p.order) || idx : idx,
          })),
        });
      }
    }

    if (data.videos !== undefined && Array.isArray(data.videos)) {
      await prisma.listingVideo.deleteMany({ where: { listingId: id } });
      const validVideos = data.videos.filter((v: any) => v && (typeof v === 'string' ? v.trim() : v.url));
      if (validVideos.length > 0) {
        await prisma.listingVideo.createMany({
          data: validVideos.map((v: any) => ({
            listingId: id,
            url: typeof v === 'string' ? v.trim() : v.url,
            title: typeof v === 'object' ? v.title : null,
          })),
        });
      }
    }

    const finalListing = await prisma.listing.findUnique({
      where: { id },
      include: { brand: true, model: true, photos: true, videos: true },
    });

    return finalListing || updated;
  }

  static async deleteListing(id: string, adminId: string) {
    const listing = await prisma.listing.findUnique({ where: { id } });
    if (!listing) {
      const err: any = new Error('Оголошення не знайдено.');
      err.isCustomUserFacing = true;
      err.statusCode = 404;
      throw err;
    }

    await prisma.listing.delete({ where: { id } });

    await prisma.adminLog.create({
      data: {
        adminId,
        action: 'ADMIN_DELETED_LISTING',
        entity: 'Listing',
        entityId: id,
        metadata: JSON.stringify({ title: listing.title }),
      },
    });

    return { success: true };
  }

  static async setStatus(id: string, status: string, adminId: string) {
    if (status === 'PUBLISHED') {
      const existing = await prisma.listing.findUnique({ where: { id } });
      if (!existing?.vinVerified) {
        const err: any = new Error(
          'Публікація неможлива: VIN-код автомобіля обовʼязково повинен бути верифікований адміністратором перед публікацією.'
        );
        err.isCustomUserFacing = true;
        err.statusCode = 400;
        throw err;
      }
    }

    const updated = await prisma.listing.update({
      where: { id },
      data: { status },
      include: { brand: true, model: true },
    });

    await prisma.adminLog.create({
      data: {
        adminId,
        action: status === 'PUBLISHED' ? 'ADMIN_PUBLISHED_LISTING' : 'ADMIN_HIDDEN_LISTING',
        entity: 'Listing',
        entityId: id,
        metadata: JSON.stringify({ status }),
      },
    });

    if (status === 'PUBLISHED') {
      await NotificationService.checkMatchesForNewListing(updated);
    }

    return updated;
  }

  // ==========================================
  // TELEGRAM BOT AUTO-PUBLICATION INTEGRATION
  // ==========================================

  static async getPendingTelegramListings(limit = 10) {
    return prisma.listing.findMany({
      where: {
        status: 'PUBLISHED',
        isTelegramPublished: false,
      },
      take: Math.min(50, Math.max(1, limit)),
      orderBy: { createdAt: 'asc' },
      include: {
        brand: true,
        model: true,
        generation: true,
        photos: {
          orderBy: [{ isMain: 'desc' }, { order: 'asc' }],
        },
      },
    });
  }

  static async markTelegramPublished(id: string, telegramMessageId?: number) {
    return prisma.listing.update({
      where: { id },
      data: {
        isTelegramPublished: true,
        telegramPublishedAt: new Date(),
        telegramMessageId: telegramMessageId ? Number(telegramMessageId) : undefined,
      },
      include: {
        brand: true,
        model: true,
      },
    });
  }

  static async resetTelegramPublished(id: string) {
    return prisma.listing.update({
      where: { id },
      data: {
        isTelegramPublished: false,
        telegramPublishedAt: null,
        telegramMessageId: null,
      },
      include: {
        brand: true,
        model: true,
      },
    });
  }

  static async resetAllTelegramPublished() {
    return prisma.listing.updateMany({
      where: { status: 'PUBLISHED' },
      data: {
        isTelegramPublished: false,
        telegramPublishedAt: null,
        telegramMessageId: null,
      },
    });
  }

  static async getTelegramStats() {
    const [totalPublished, telegramPublished, pendingCount] = await Promise.all([
      prisma.listing.count({ where: { status: 'PUBLISHED' } }),
      prisma.listing.count({ where: { isTelegramPublished: true } }),
      prisma.listing.count({ where: { status: 'PUBLISHED', isTelegramPublished: false } }),
    ]);
    return { totalPublished, telegramPublished, pendingCount };
  }
}
