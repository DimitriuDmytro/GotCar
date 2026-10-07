import { prisma } from '../prisma.js';
import { AnalyticsService } from './analytics.service.js';

export class SettingsService {
  static async getContactSettings() {
    let settings = await prisma.contactSettings.findFirst();
    if (!settings) {
      settings = await prisma.contactSettings.create({
        data: { id: 'default' },
      });
    }
    return settings;
  }

  static async updateContactSettings(data: any, adminId: string) {
    const updated = await prisma.contactSettings.upsert({
      where: { id: 'default' },
      update: {
        phone: data.phone,
        whatsapp: data.whatsapp,
        viber: data.viber,
        telegram: data.telegram,
        instagram: data.instagram,
        threads: data.threads,
        email: data.email,
        address: data.address,
        workingHours: data.workingHours,
      },
      create: {
        id: 'default',
        phone: data.phone || '+380 99 491 42 88',
        whatsapp: data.whatsapp || 'https://wa.me/380994914288',
        viber: data.viber || 'viber://chat?number=%2B380994914288',
        telegram: data.telegram || 'https://t.me/gotcarofficial',
        instagram: data.instagram || 'https://www.instagram.com/gotcar.official',
        threads: data.threads || 'https://www.threads.net/@gotcar.official',
        email: data.email || 'gotcarofficial@gmail.com',
        address: data.address || '',
        workingHours: data.workingHours || 'Пн-Сб: 09:00 - 20:00, Нд: 10:00 - 18:00',
      },
    });

    await prisma.adminLog.create({
      data: {
        adminId,
        action: 'ADMIN_UPDATED_SETTINGS',
        entity: 'ContactSettings',
        metadata: JSON.stringify(data),
      },
    });

    return updated;
  }

  static async getSiteSettings() {
    let settings = await prisma.siteSettings.findFirst();
    if (!settings) {
      settings = await prisma.siteSettings.create({
        data: { id: 'default' },
      });
    }
    return settings;
  }

  static async updateSiteSettings(data: any, adminId: string) {
    const updated = await prisma.siteSettings.upsert({
      where: { id: 'default' },
      update: {
        heroTitle: data.heroTitle,
        heroSubtitle: data.heroSubtitle,
        usdToUahRate: data.usdToUahRate ? Number(data.usdToUahRate) : undefined,
        eurToUsdRate: data.eurToUsdRate ? Number(data.eurToUsdRate) : undefined,
        showViewsToPublic: data.showViewsToPublic !== undefined ? Boolean(data.showViewsToPublic) : undefined,
        showLikesToPublic: data.showLikesToPublic !== undefined ? Boolean(data.showLikesToPublic) : undefined,
      },
      create: {
        id: 'default',
        heroTitle: data.heroTitle || 'Знайди автомобіль своєї мрії',
        heroSubtitle: data.heroSubtitle || 'Переглядай перевірені пропозиції та знаходь авто без зайвих складнощів.',
        usdToUahRate: Number(data.usdToUahRate) || 41.5,
        eurToUsdRate: Number(data.eurToUsdRate) || 1.08,
        showViewsToPublic: Boolean(data.showViewsToPublic),
        showLikesToPublic: Boolean(data.showLikesToPublic),
      },
    });

    await prisma.adminLog.create({
      data: {
        adminId,
        action: 'ADMIN_UPDATED_SETTINGS',
        entity: 'SiteSettings',
        metadata: JSON.stringify(data),
      },
    });

    return updated;
  }
}

export class AdminService {
  static async getDashboardStats() {
    const [
      totalCars,
      activeCars,
      hiddenCars,
      totalUsers,
      newSubmissions,
      totalSubmissions,
      totalLikes,
      totalFavorites,
      totalViews,
      totalMessages,
      recentSubmissions,
      recentAuditLogs,
    ] = await Promise.all([
      prisma.listing.count(),
      prisma.listing.count({ where: { status: 'PUBLISHED' } }),
      prisma.listing.count({ where: { status: 'HIDDEN' } }),
      prisma.user.count({ where: { role: 'USER' } }),
      prisma.vehicleSubmissionRequest.count({ where: { status: 'NEW' } }),
      prisma.vehicleSubmissionRequest.count(),
      prisma.like.count(),
      prisma.favorite.count(),
      prisma.listing.aggregate({ _sum: { viewsCount: true } }),
      prisma.message.count(),
      prisma.vehicleSubmissionRequest.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.adminLog.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: { admin: { select: { email: true, profile: true } } },
      }),
    ]);

    const chartData = await AnalyticsService.getRealMonthlyPlatformAnalytics();

    return {
      metrics: {
        totalCars,
        activeCars,
        hiddenCars,
        totalUsers,
        newSubmissions,
        totalSubmissions,
        totalLikes,
        totalFavorites,
        totalViews: totalViews._sum.viewsCount || 0,
        totalMessages,
      },
      recentSubmissions,
      recentAuditLogs,
      chartData,
    };
  }

  static async getDailyAnalytics(monthQuery?: string) {
    const all = await AnalyticsService.getRealMonthlyPlatformAnalytics();
    if (!monthQuery) return all;
    const found = all.find(
      (m) =>
        m.month.toLowerCase() === monthQuery.toLowerCase() ||
        m.fullName.toLowerCase().includes(monthQuery.toLowerCase()) ||
        String(m.monthNumber) === monthQuery
    );
    return found || all[all.length - 1];
  }

  static async getUsers(query: { search?: string; status?: string; role?: string; userType?: string; page?: number; limit?: number }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 50));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (query.status) where.status = query.status;
    if (query.role) where.role = query.role;

    if (query.search) {
      where.OR = [
        { email: { contains: query.search } },
        { phone: { contains: query.search } },
        { profile: { firstName: { contains: query.search } } },
        { profile: { lastName: { contains: query.search } } },
      ];
    }

    if (query.userType === 'sellers') {
      where.submissions = { some: {} };
    } else if (query.userType === 'buyers') {
      where.OR = [
        ...(where.OR || []),
        { favorites: { some: {} } },
        { likes: { some: {} } },
      ];
    }

    const [total, items, sellerCount, buyerCount, allCount] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          profile: true,
          submissions: {
            select: {
              id: true,
              brand: true,
              model: true,
              year: true,
              price: true,
              status: true,
              photos: true,
              specs: true,
              createdAt: true,
            },
            orderBy: { createdAt: 'desc' },
            take: 5,
          },
          favorites: {
            include: {
              listing: {
                select: {
                  id: true,
                  title: true,
                  year: true,
                  priceUsd: true,
                  photos: { select: { url: true }, take: 1 },
                },
              },
            },
            orderBy: { createdAt: 'desc' },
            take: 5,
          },
          likes: {
            include: {
              listing: {
                select: {
                  id: true,
                  title: true,
                  year: true,
                  priceUsd: true,
                  photos: { select: { url: true }, take: 1 },
                },
              },
            },
            orderBy: { createdAt: 'desc' },
            take: 5,
          },
          conversations: {
            select: { id: true, updatedAt: true },
            orderBy: { updatedAt: 'desc' },
            take: 1,
          },
          _count: { select: { favorites: true, likes: true, submissions: true } },
        },
      }),
      prisma.user.count({ where: { submissions: { some: {} } } }),
      prisma.user.count({ where: { OR: [{ favorites: { some: {} } }, { likes: { some: {} } }] } }),
      prisma.user.count(),
    ]);

    return {
      counts: {
        all: allCount,
        sellers: sellerCount,
        buyers: buyerCount,
      },
      items: items.map((u) => {
        // Collect selling cars
        const sellingCars = (u.submissions || []).map((sub: any) => {
          let photo = null;
          if (sub.photos) {
            try {
              const p = JSON.parse(sub.photos);
              if (Array.isArray(p) && p.length > 0) photo = p[0];
            } catch {}
          }
          return {
            id: sub.id,
            brand: sub.brand,
            model: sub.model,
            year: sub.year,
            price: sub.price,
            title: `${sub.brand} ${sub.model} (${sub.year} р.)`,
            status: sub.status,
            photo,
          };
        });

        // Collect buying/interested cars
        const buyingMap = new Map();
        (u.favorites || []).forEach((f: any) => {
          if (f.listing) {
            buyingMap.set(f.listing.id, {
              id: f.listing.id,
              title: f.listing.title,
              year: f.listing.year,
              price: f.listing.priceUsd,
              photo: f.listing.photos?.[0]?.url || null,
              type: 'FAVORITE',
            });
          }
        });
        (u.likes || []).forEach((l: any) => {
          if (l.listing && !buyingMap.has(l.listing.id)) {
            buyingMap.set(l.listing.id, {
              id: l.listing.id,
              title: l.listing.title,
              year: l.listing.year,
              price: l.listing.priceUsd,
              photo: l.listing.photos?.[0]?.url || null,
              type: 'LIKE',
            });
          }
        });
        const buyingCars = Array.from(buyingMap.values());

        // Intent determination
        let userIntent: 'SELLER' | 'BUYER' | 'BOTH' | 'VIEWER' = 'VIEWER';
        if (sellingCars.length > 0 && buyingCars.length > 0) userIntent = 'BOTH';
        else if (sellingCars.length > 0) userIntent = 'SELLER';
        else if (buyingCars.length > 0) userIntent = 'BUYER';

        return {
          id: u.id,
          email: u.email,
          phone: u.phone,
          role: u.role,
          status: u.status,
          profile: u.profile,
          userIntent,
          sellingCars,
          buyingCars,
          conversationId: u.conversations?.[0]?.id || null,
          favoritesCount: u._count.favorites,
          likesCount: u._count.likes,
          submissionsCount: u._count.submissions,
          createdAt: u.createdAt,
        };
      }),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async toggleUserBlock(userId: string, adminId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      const err: any = new Error('Користувача не знайдено.');
      err.isCustomUserFacing = true;
      err.statusCode = 404;
      throw err;
    }

    const newStatus = user.status === 'ACTIVE' ? 'BLOCKED' : 'ACTIVE';
    const updated = await prisma.user.update({
      where: { id: userId },
      data: { status: newStatus },
    });

    await prisma.adminLog.create({
      data: {
        adminId,
        action: newStatus === 'BLOCKED' ? 'ADMIN_BLOCKED_USER' : 'ADMIN_UNBLOCKED_USER',
        entity: 'User',
        entityId: userId,
        metadata: JSON.stringify({ email: user.email, status: newStatus }),
      },
    });

    return updated;
  }

  static async getReports() {
    return prisma.report.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        listing: { select: { id: true, title: true, priceUsd: true } },
        user: { select: { id: true, email: true } },
      },
    });
  }

  static async createReport(data: { listingId: string; reason: string; comment: string; userId?: string }) {
    return prisma.report.create({
      data: {
        listingId: data.listingId,
        userId: data.userId || null,
        reason: data.reason,
        comment: data.comment,
        status: 'PENDING',
      },
    });
  }

  static async updateReportStatus(id: string, status: string) {
    return prisma.report.update({
      where: { id },
      data: { status },
    });
  }

  static async getBrands() {
    return prisma.brand.findMany({
      orderBy: { name: 'asc' },
      include: {
        models: {
          orderBy: { name: 'asc' },
        },
      },
    });
  }

  static async createBrand(data: { name: string; isPopular?: boolean; logoUrl?: string }, adminId: string) {
    const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const brand = await prisma.brand.create({
      data: {
        name: data.name,
        slug,
        isPopular: Boolean(data.isPopular),
        logoUrl: data.logoUrl || null,
      },
    });

    await prisma.adminLog.create({
      data: {
        adminId,
        action: 'ADMIN_CREATED_BRAND',
        entity: 'Brand',
        entityId: brand.id,
      },
    });

    return brand;
  }

  static async createModel(data: { brandId: string; name: string }, adminId: string) {
    const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const model = await prisma.model.create({
      data: {
        brandId: data.brandId,
        name: data.name,
        slug,
      },
    });

    await prisma.adminLog.create({
      data: {
        adminId,
        action: 'ADMIN_CREATED_MODEL',
        entity: 'Model',
        entityId: model.id,
      },
    });

    return model;
  }
}
