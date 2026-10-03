import { prisma } from '../prisma.js';
import { NotificationService } from './notifications.service.js';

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

export class ListingsService {
  static async getListings(filters: ListingFilterQuery, currentUserId?: string) {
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

    const enhancedItems = items.map((car) => {
      const isBoosted = car.isBoostEnabled !== false;
      const hash = car.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
      const dynamicViewers =
        isBoosted && car.viewersNow !== null && car.viewersNow !== undefined && car.viewersNow > 0
          ? car.viewersNow
          : isBoosted
          ? Math.max(2, (hash % 7) + 3)
          : null;

      return {
        ...car,
        likesCount: car._count.likes + (isBoosted ? (car.boostLikes || 0) : 0),
        favoritesCount: car._count.favorites,
        viewersNow: dynamicViewers,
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

  static async getById(idOrSlug: string, currentUserId?: string, recordView = false) {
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

    if (recordView) {
      await prisma.listing.update({
        where: { id: listing.id },
        data: { viewsCount: { increment: 1 } },
      });
      if (currentUserId) {
        await prisma.listingView.create({
          data: { listingId: listing.id, userId: currentUserId },
        }).catch(() => {});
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

    const hash = listing.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const isBoosted = listing.isBoostEnabled !== false;
    const dynamicViewers =
      isBoosted && listing.viewersNow !== null && listing.viewersNow !== undefined && listing.viewersNow > 0
        ? listing.viewersNow
        : isBoosted
        ? Math.max(3, (hash % 8) + 4)
        : null;

    return {
      ...listing,
      likesCount: listing._count.likes + (isBoosted ? (listing.boostLikes || 0) : 0),
      favoritesCount: listing._count.favorites,
      viewersNow: dynamicViewers,
      oldPriceUsd: isBoosted ? listing.oldPriceUsd : null,
      badge: isBoosted ? listing.badge : null,
      isHot: isBoosted ? listing.isHot : false,
      isLiked,
      isFavorite,
      similarCars: similarCars.map((s) => ({
        ...s,
        likesCount: s._count.likes + (s.isBoostEnabled !== false ? (s.boostLikes || 0) : 0),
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
        priceUsd,
        priceUah,
        mileage: Number(data.mileage),
        bodyType: data.bodyType || 'SUV',
        fuelType: data.fuelType || 'Бензин',
        engineVolume: String(data.engineVolume || '2.0'),
        enginePower: data.enginePower ? Number(data.enginePower) : null,
        gearbox: data.gearbox || 'Автомат',
        driveType: data.driveType || 'Повний',
        color: data.color || 'Чорний',
        city: data.city || 'Київ',
        region: data.region || 'Київська обл.',
        vin: data.vin || '',
        vinVerified: Boolean(data.vinVerified),
        description: data.description || '',
        status: data.status || 'DRAFT',
        isFeatured: Boolean(data.isFeatured),
        isHot: Boolean(data.isHot),
        isBoostEnabled: data.isBoostEnabled !== undefined ? Boolean(data.isBoostEnabled) : true,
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
        priceUsd,
        priceUah,
        mileage: data.mileage !== undefined ? Number(data.mileage) : existing.mileage,
        bodyType: data.bodyType !== undefined ? data.bodyType : existing.bodyType,
        fuelType: data.fuelType !== undefined ? data.fuelType : existing.fuelType,
        engineVolume: data.engineVolume !== undefined ? String(data.engineVolume) : existing.engineVolume,
        enginePower: data.enginePower !== undefined ? Number(data.enginePower) : existing.enginePower,
        gearbox: data.gearbox !== undefined ? data.gearbox : existing.gearbox,
        driveType: data.driveType !== undefined ? data.driveType : existing.driveType,
        color: data.color !== undefined ? data.color : existing.color,
        city: data.city !== undefined ? data.city : existing.city,
        region: data.region !== undefined ? data.region : existing.region,
        vin: data.vin !== undefined ? data.vin : existing.vin,
        vinVerified: data.vinVerified !== undefined ? Boolean(data.vinVerified) : existing.vinVerified,
        description: data.description !== undefined ? data.description : existing.description,
        status: data.status !== undefined ? data.status : existing.status,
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
}
