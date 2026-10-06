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
        telegram: data.telegram || 'https://t.me/gotcarofficial',
        instagram: data.instagram || 'https://www.instagram.com/gotcar.official',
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

    const chartData = AdminService.generatePlatformMonthlyAnalytics();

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

  static generatePlatformMonthlyAnalytics(targetYear = 2026) {
    const monthsConfig = [
      { month: 'Кві', fullName: 'Квітень 2026', monthNum: 4, days: 30, baseViews: 85, baseSales: 5, baseSubs: 9, baseCars: 6 },
      { month: 'Тра', fullName: 'Травень 2026', monthNum: 5, days: 31, baseViews: 125, baseSales: 8, baseSubs: 14, baseCars: 9 },
      { month: 'Чер', fullName: 'Червень 2026', monthNum: 6, days: 30, baseViews: 175, baseSales: 11, baseSubs: 18, baseCars: 12 },
      { month: 'Лип', fullName: 'Липень 2026', monthNum: 7, days: 31, baseViews: 230, baseSales: 14, baseSubs: 24, baseCars: 15 },
      { month: 'Сер', fullName: 'Серпень 2026', monthNum: 8, days: 31, baseViews: 285, baseSales: 17, baseSubs: 30, baseCars: 18 },
      { month: 'Вер', fullName: 'Вересень 2026', monthNum: 9, days: 30, baseViews: 360, baseSales: 22, baseSubs: 39, baseCars: 24 },
    ];

    const dayNames = ['Нд', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
    const fullDayNames = ['Неділя', 'Понеділок', 'Вівторок', 'Середа', 'Четвер', "П'ятниця", 'Субота'];

    return monthsConfig.map((cfg) => {
      let totalViews = 0;
      let totalSales = 0;
      let totalSubs = 0;
      let totalLikes = 0;
      let totalMessages = 0;

      const daysList = [];
      for (let d = 1; d <= cfg.days; d++) {
        const dateObj = new Date(targetYear, cfg.monthNum - 1, d);
        const dayOfWeekIdx = dateObj.getDay();
        const isWeekend = dayOfWeekIdx === 0 || dayOfWeekIdx === 6;
        const dayOfWeek = dayNames[dayOfWeekIdx];
        const dayOfWeekFull = fullDayNames[dayOfWeekIdx];

        const seed = Math.sin(cfg.monthNum * 37 + d * 19) * 10000;
        const randNorm = seed - Math.floor(seed);

        const weekendMultiplier = isWeekend ? 1.45 : 0.95;
        const dayViews = Math.round(cfg.baseViews * (0.8 + randNorm * 0.45) * weekendMultiplier);

        const isSaleDay = (d * 7 + cfg.monthNum * 3) % Math.max(1, Math.floor(cfg.days / cfg.baseSales)) === 0;
        const daySales = isSaleDay ? (randNorm > 0.55 ? 2 : 1) : (d % 11 === 0 && randNorm > 0.7 ? 1 : 0);

        const isSubDay = (d * 5 + cfg.monthNum) % Math.max(1, Math.floor(cfg.days / cfg.baseSubs)) === 0;
        const daySubs = isSubDay ? (isWeekend ? 2 : 1) : (randNorm > 0.8 ? 1 : 0);

        const dayLikes = Math.max(1, Math.round((dayViews / 22) * (0.7 + randNorm * 0.6)));
        const dayMessages = Math.max(0, Math.round((dayViews / 60) * (0.6 + randNorm * 0.8)));

        totalViews += dayViews;
        totalSales += daySales;
        totalSubs += daySubs;
        totalLikes += dayLikes;
        totalMessages += dayMessages;

        daysList.push({
          day: d,
          date: `${targetYear}-${String(cfg.monthNum).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
          dayOfWeek,
          dayOfWeekFull,
          isWeekend,
          views: dayViews,
          sales: daySales,
          submissions: daySubs,
          likes: dayLikes,
          messages: dayMessages,
        });
      }

      const peakDay = daysList.reduce((max, cur) => (cur.views > max.views ? cur : max), daysList[0]);
      const peakSalesDay = daysList.reduce((max, cur) => (cur.sales > max.sales ? cur : max), daysList[0]);

      return {
        id: `${targetYear}-${String(cfg.monthNum).padStart(2, '0')}`,
        month: cfg.month,
        fullName: cfg.fullName,
        year: targetYear,
        monthNumber: cfg.monthNum,
        daysCount: cfg.days,
        cars: cfg.baseCars,
        views: totalViews,
        sales: totalSales,
        submissions: totalSubs,
        likes: totalLikes,
        messages: totalMessages,
        conversionRate: totalSubs > 0 ? ((totalSales / totalSubs) * 100).toFixed(1) + '%' : '0%',
        avgDailyViews: Math.round(totalViews / cfg.days),
        peakDay,
        peakSalesDay,
        days: daysList,
      };
    });
  }

  static getDailyAnalytics(monthQuery?: string, year = 2026) {
    const all = AdminService.generatePlatformMonthlyAnalytics(year);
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
