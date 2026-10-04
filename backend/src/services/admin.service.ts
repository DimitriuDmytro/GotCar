import { prisma } from '../prisma.js';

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
        email: data.email,
        address: data.address,
        workingHours: data.workingHours,
      },
      create: {
        id: 'default',
        phone: data.phone || '+380 67 111 22 33',
        whatsapp: data.whatsapp || 'https://wa.me/380671112233',
        viber: data.viber || 'viber://chat?number=%2B380671112233',
        telegram: data.telegram || 'https://t.me/godcar_ua',
        instagram: data.instagram || 'https://instagram.com/godcar.ua',
        email: data.email || 'info@godcar.ua',
        address: data.address || 'м. Київ, вул. Автомобільна, 1',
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

    // Grouping for monthly/weekly chart simulation
    const chartData = [
      { month: 'Кві', cars: 4, views: 1200, submissions: 6 },
      { month: 'Тра', cars: 7, views: 2400, submissions: 11 },
      { month: 'Чер', cars: 9, views: 3600, submissions: 14 },
      { month: 'Лип', cars: 12, views: 5100, submissions: 19 },
      { month: 'Сер', cars: 15, views: 6800, submissions: 24 },
      { month: 'Вер', cars: 18, views: 8900, submissions: 31 },
    ];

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

  static async getUsers(query: { search?: string; status?: string; page?: number; limit?: number }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(query.limit) || 20));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (query.status) where.status = query.status;
    if (query.search) {
      where.OR = [
        { email: { contains: query.search } },
        { phone: { contains: query.search } },
        { profile: { firstName: { contains: query.search } } },
        { profile: { lastName: { contains: query.search } } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          profile: true,
          _count: { select: { favorites: true, likes: true, submissions: true } },
        },
      }),
    ]);

    return {
      items: items.map((u) => ({
        id: u.id,
        email: u.email,
        phone: u.phone,
        role: u.role,
        status: u.status,
        profile: u.profile,
        favoritesCount: u._count.favorites,
        likesCount: u._count.likes,
        submissionsCount: u._count.submissions,
        createdAt: u.createdAt,
      })),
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
