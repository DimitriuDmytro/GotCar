import { prisma } from '../prisma.js';

export interface TrackPageViewInput {
  visitorId: string;
  userId?: string | null;
  path: string;
  title?: string | null;
  referrer?: string | null;
  device?: string | null;
  browser?: string | null;
  os?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface TrackEventInput {
  visitorId: string;
  userId?: string | null;
  category: string; // ENGAGEMENT, CONVERSION, NAVIGATION, CONTACT, SEARCH, VIN
  action: string;
  label?: string | null;
  metadata?: any;
  path?: string | null;
  ipAddress?: string | null;
}

export class AnalyticsService {
  /**
   * Track a single page view
   */
  static async trackPageView(data: TrackPageViewInput) {
    if (!data.visitorId || !data.path) return null;

    // Clean and normalize path
    const normalizedPath = data.path.split('?')[0].trim() || '/';

    // Parse referrer source
    const rawReferrer = data.referrer || '';
    let parsedSource = 'Direct';
    if (rawReferrer) {
      const lower = rawReferrer.toLowerCase();
      if (lower.includes('t.me') || lower.includes('telegram')) parsedSource = 'Telegram';
      else if (lower.includes('instagram')) parsedSource = 'Instagram';
      else if (lower.includes('threads.net')) parsedSource = 'Threads';
      else if (lower.includes('google')) parsedSource = 'Google';
      else if (lower.includes('facebook') || lower.includes('fb.com')) parsedSource = 'Facebook';
      else if (lower.includes('viber')) parsedSource = 'Viber';
      else if (lower.includes('whatsapp')) parsedSource = 'WhatsApp';
      else parsedSource = 'Other';
    }

    return prisma.pageView.create({
      data: {
        visitorId: data.visitorId,
        userId: data.userId || null,
        path: normalizedPath,
        title: data.title || null,
        referrer: parsedSource,
        device: data.device || 'desktop',
        browser: data.browser || 'Other',
        os: data.os || 'Other',
        ipAddress: data.ipAddress || null,
        userAgent: data.userAgent ? data.userAgent.slice(0, 500) : null,
      },
    });
  }

  /**
   * Track custom interaction or conversion event
   */
  static async trackEvent(data: TrackEventInput) {
    if (!data.visitorId || !data.action) return null;

    let metaString: string | null = null;
    if (data.metadata) {
      try {
        metaString = typeof data.metadata === 'string' ? data.metadata : JSON.stringify(data.metadata);
      } catch {
        metaString = null;
      }
    }

    return prisma.analyticsEvent.create({
      data: {
        visitorId: data.visitorId,
        userId: data.userId || null,
        category: data.category || 'ENGAGEMENT',
        action: data.action,
        label: data.label || null,
        metadata: metaString,
        path: data.path || null,
        ipAddress: data.ipAddress || null,
      },
    });
  }

  /**
   * Get full analytics dashboard data for admin panel
   */
  static async getAnalyticsDashboard(period: 'today' | '7d' | '30d' | '90d' | 'all' = '30d') {
    const now = new Date();

    // Start of today (00:00:00 local time)
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterdayStart = new Date(todayStart.getTime() - 24 * 60 * 60 * 1000);
    const fifteenMinutesAgo = new Date(now.getTime() - 15 * 60 * 1000);

    let startDate: Date;
    let daysCount = 30;

    switch (period) {
      case 'today':
        startDate = todayStart;
        daysCount = 1;
        break;
      case '7d':
        startDate = new Date(todayStart.getTime() - 6 * 24 * 60 * 60 * 1000);
        daysCount = 7;
        break;
      case '30d':
        startDate = new Date(todayStart.getTime() - 29 * 24 * 60 * 60 * 1000);
        daysCount = 30;
        break;
      case '90d':
        startDate = new Date(todayStart.getTime() - 89 * 24 * 60 * 60 * 1000);
        daysCount = 90;
        break;
      case 'all':
      default:
        startDate = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
        daysCount = 180;
        break;
    }

    // 1. Fetch real raw records in period
    const [
      pageViews,
      events,
      submissionsInPeriod,
      vinChecksInPeriod,
      listingViewsInPeriod,
      totalListingsCount,
      activeUsersNow,
      todayViewsCount,
      yesterdayViewsCount,
    ] = await Promise.all([
      prisma.pageView.findMany({
        where: { createdAt: { gte: startDate } },
        select: {
          id: true,
          visitorId: true,
          path: true,
          title: true,
          referrer: true,
          device: true,
          browser: true,
          os: true,
          createdAt: true,
        },
      }),
      prisma.analyticsEvent.findMany({
        where: { createdAt: { gte: startDate } },
        select: {
          id: true,
          visitorId: true,
          category: true,
          action: true,
          label: true,
          path: true,
          createdAt: true,
        },
      }),
      prisma.vehicleSubmissionRequest.findMany({
        where: { createdAt: { gte: startDate } },
        select: { id: true, brand: true, model: true, price: true, createdAt: true },
      }),
      prisma.vinCheck.findMany({
        where: { createdAt: { gte: startDate } },
        select: { id: true, vin: true, status: true, createdAt: true },
      }),
      prisma.listingView.findMany({
        where: { createdAt: { gte: startDate } },
        select: { id: true, listingId: true, createdAt: true },
      }),
      prisma.listing.count({ where: { status: 'PUBLISHED' } }),
      // Active in last 15 mins
      prisma.pageView.groupBy({
        by: ['visitorId'],
        where: { createdAt: { gte: fifteenMinutesAgo } },
      }),
      // Today pageviews
      prisma.pageView.count({
        where: { createdAt: { gte: todayStart } },
      }),
      // Yesterday pageviews
      prisma.pageView.count({
        where: {
          createdAt: {
            gte: yesterdayStart,
            lt: todayStart,
          },
        },
      }),
    ]);

    // Unique visitors in period
    const uniqueVisitorSet = new Set(pageViews.map((pv) => pv.visitorId));
    const totalVisitors = uniqueVisitorSet.size;
    const totalViews = pageViews.length;

    // Today unique visitors
    const todayVisitorSet = new Set(
      pageViews.filter((pv) => pv.createdAt >= todayStart).map((pv) => pv.visitorId)
    );
    const todayVisitors = todayVisitorSet.size;

    // Yesterday unique visitors
    const yesterdayVisitorSet = new Set(
      pageViews
        .filter((pv) => pv.createdAt >= yesterdayStart && pv.createdAt < todayStart)
        .map((pv) => pv.visitorId)
    );
    const yesterdayVisitors = yesterdayVisitorSet.size;

    // Key conversion counts
    const contactEvents = events.filter((e) => e.category === 'CONTACT' || e.action.includes('CLICK'));
    const totalContacts = contactEvents.length;
    const totalSubmissions = submissionsInPeriod.length;
    const totalVinChecks = vinChecksInPeriod.length;
    const totalCarViews = listingViewsInPeriod.length;

    // Conversion rate: visitors who clicked contact or made a submission
    const convertingVisitors = new Set([
      ...contactEvents.map((e) => e.visitorId),
      ...submissionsInPeriod.map((s) => s.id), // placeholder if submission had visitor
    ]);
    const conversionRate = totalVisitors > 0
      ? ((convertingVisitors.size / totalVisitors) * 100).toFixed(1)
      : '0.0';

    // 2. Build Daily Breakdown (TimeSeries)
    const ukrainianMonths = ['Січ', 'Лют', 'Бер', 'Кві', 'Тра', 'Чер', 'Лип', 'Сер', 'Вер', 'Жов', 'Лис', 'Гру'];
    const ukrainianDaysOfWeek = ['Нд', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

    const dailyMap: Record<string, {
      date: string;
      label: string;
      shortLabel: string;
      dayOfWeek: string;
      views: number;
      visitors: Set<string>;
      submissions: number;
      vinChecks: number;
      carViews: number;
      contacts: number;
    }> = {};

    // Initialize all dates in range with 0
    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date(todayStart.getTime() - i * 24 * 60 * 60 * 1000);
      const dateKey = d.toISOString().split('T')[0];
      const dayNum = d.getDate();
      const monthShort = ukrainianMonths[d.getMonth()];
      const dayOfWeek = ukrainianDaysOfWeek[d.getDay()];

      dailyMap[dateKey] = {
        date: dateKey,
        label: `${dayNum} ${monthShort}`,
        shortLabel: `${dayNum}`,
        dayOfWeek,
        views: 0,
        visitors: new Set<string>(),
        submissions: 0,
        vinChecks: 0,
        carViews: 0,
        contacts: 0,
      };
    }

    // Populate PageViews
    for (const pv of pageViews) {
      const dateKey = pv.createdAt.toISOString().split('T')[0];
      if (dailyMap[dateKey]) {
        dailyMap[dateKey].views++;
        dailyMap[dateKey].visitors.add(pv.visitorId);
      }
    }

    // Populate Submissions
    for (const sub of submissionsInPeriod) {
      const dateKey = sub.createdAt.toISOString().split('T')[0];
      if (dailyMap[dateKey]) {
        dailyMap[dateKey].submissions++;
      }
    }

    // Populate VIN checks
    for (const vc of vinChecksInPeriod) {
      const dateKey = vc.createdAt.toISOString().split('T')[0];
      if (dailyMap[dateKey]) {
        dailyMap[dateKey].vinChecks++;
      }
    }

    // Populate Car views
    for (const cv of listingViewsInPeriod) {
      const dateKey = cv.createdAt.toISOString().split('T')[0];
      if (dailyMap[dateKey]) {
        dailyMap[dateKey].carViews++;
      }
    }

    // Populate Contacts
    for (const c of contactEvents) {
      const dateKey = c.createdAt.toISOString().split('T')[0];
      if (dailyMap[dateKey]) {
        dailyMap[dateKey].contacts++;
      }
    }

    const timeSeries = Object.values(dailyMap).map((d) => ({
      date: d.date,
      label: d.label,
      shortLabel: d.shortLabel,
      dayOfWeek: d.dayOfWeek,
      views: d.views,
      visitors: d.visitors.size,
      submissions: d.submissions,
      vinChecks: d.vinChecks,
      carViews: d.carViews,
      contacts: d.contacts,
      totalActions: d.submissions + d.vinChecks + d.contacts,
    }));

    // 3. Top Pages
    const pageCounts: Record<string, { views: number; visitors: Set<string>; title?: string }> = {};
    for (const pv of pageViews) {
      if (!pageCounts[pv.path]) {
        pageCounts[pv.path] = { views: 0, visitors: new Set(), title: pv.title || undefined };
      }
      pageCounts[pv.path].views++;
      pageCounts[pv.path].visitors.add(pv.visitorId);
      if (pv.title && !pageCounts[pv.path].title) {
        pageCounts[pv.path].title = pv.title;
      }
    }

    const topPages = Object.entries(pageCounts)
      .map(([path, data]) => ({
        path,
        title: data.title || getPageTitleFallback(path),
        views: data.views,
        visitors: data.visitors.size,
        percentage: totalViews > 0 ? Math.round((data.views / totalViews) * 100) : 0,
      }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 10);

    // 4. Traffic Sources
    const sourceCounts: Record<string, number> = {
      Direct: 0,
      Telegram: 0,
      Instagram: 0,
      Threads: 0,
      Google: 0,
      Facebook: 0,
      Other: 0,
    };
    for (const pv of pageViews) {
      const src = pv.referrer && sourceCounts[pv.referrer] !== undefined ? pv.referrer : 'Direct';
      sourceCounts[src] = (sourceCounts[src] || 0) + 1;
    }
    const trafficSources = Object.entries(sourceCounts)
      .map(([name, count]) => ({
        name,
        count,
        percentage: totalViews > 0 ? Math.round((count / totalViews) * 100) : 0,
      }))
      .filter((s) => s.count > 0 || ['Direct', 'Telegram', 'Instagram', 'Google'].includes(s.name))
      .sort((a, b) => b.count - a.count);

    // 5. Devices & Browsers
    const deviceCounts: Record<string, number> = { desktop: 0, mobile: 0, tablet: 0 };
    const browserCounts: Record<string, number> = {};

    for (const pv of pageViews) {
      const d = (pv.device || 'desktop').toLowerCase();
      if (deviceCounts[d] !== undefined) deviceCounts[d]++;
      else deviceCounts['desktop']++;

      const b = pv.browser || 'Other';
      browserCounts[b] = (browserCounts[b] || 0) + 1;
    }

    const devices = [
      { name: 'Мобільні (Mobile)', count: deviceCounts.mobile, percentage: totalViews > 0 ? Math.round((deviceCounts.mobile / totalViews) * 100) : 0 },
      { name: 'Компʼютери (Desktop)', count: deviceCounts.desktop, percentage: totalViews > 0 ? Math.round((deviceCounts.desktop / totalViews) * 100) : 0 },
      { name: 'Планшети (Tablet)', count: deviceCounts.tablet, percentage: totalViews > 0 ? Math.round((deviceCounts.tablet / totalViews) * 100) : 0 },
    ];

    const browsers = Object.entries(browserCounts)
      .map(([name, count]) => ({
        name,
        count,
        percentage: totalViews > 0 ? Math.round((count / totalViews) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // 6. Recent Real-Time Activity Log
    const [latestViews, latestEvents] = await Promise.all([
      prisma.pageView.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        select: { id: true, path: true, title: true, device: true, createdAt: true },
      }),
      prisma.analyticsEvent.findMany({
        take: 15,
        orderBy: { createdAt: 'desc' },
        select: { id: true, category: true, action: true, label: true, createdAt: true },
      }),
    ]);

    const activityFeed = [
      ...latestViews.map((v) => ({
        id: `view-${v.id}`,
        type: 'PAGE_VIEW',
        title: `Перегляд: ${v.title || v.path}`,
        subtitle: v.path,
        device: v.device,
        createdAt: v.createdAt,
      })),
      ...latestEvents.map((e) => ({
        id: `event-${e.id}`,
        type: e.category,
        title: formatEventTitle(e.action, e.label),
        subtitle: e.label || e.action,
        device: 'unknown',
        createdAt: e.createdAt,
      })),
    ]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 20);

    return {
      period,
      summary: {
        totalVisitors,
        totalViews,
        todayVisitors,
        todayViews: todayViewsCount,
        yesterdayVisitors,
        yesterdayViews: yesterdayViewsCount,
        onlineNow: activeUsersNow.length,
        totalSubmissions,
        totalVinChecks,
        totalCarViews,
        totalContacts,
        conversionRate,
        totalActiveCars: totalListingsCount,
      },
      timeSeries,
      topPages,
      trafficSources,
      devices,
      browsers,
      activityFeed,
    };
  }

  /**
   * Real platform monthly analytics for the main admin dashboard (/admin)
   * Replaces the former synthetic sine-wave generator with real DB counts!
   */
  static async getRealMonthlyPlatformAnalytics() {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth(); // 0-indexed

    const monthNamesUk = ['Січ', 'Лют', 'Бер', 'Кві', 'Тра', 'Чер', 'Лип', 'Сер', 'Вер', 'Жов', 'Лис', 'Гру'];
    const monthFullNamesUk = [
      'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
      'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'
    ];

    // Generate last 6 calendar months ending with current month
    const monthsResult = [];

    for (let i = 5; i >= 0; i--) {
      const monthDate = new Date(currentYear, currentMonth - i, 1);
      const mYear = monthDate.getFullYear();
      const mIndex = monthDate.getMonth();
      const nextMonthDate = new Date(mYear, mIndex + 1, 1);
      const daysInMonth = new Date(mYear, mIndex + 1, 0).getDate();

      // Query real DB counts for this exact calendar month
      const [
        pageViewsCount,
        submissionsCount,
        likesCount,
        messagesCount,
        listingViewsCount,
      ] = await Promise.all([
        prisma.pageView.count({
          where: { createdAt: { gte: monthDate, lt: nextMonthDate } },
        }),
        prisma.vehicleSubmissionRequest.count({
          where: { createdAt: { gte: monthDate, lt: nextMonthDate } },
        }),
        prisma.like.count({
          where: { createdAt: { gte: monthDate, lt: nextMonthDate } },
        }),
        prisma.message.count({
          where: { createdAt: { gte: monthDate, lt: nextMonthDate } },
        }),
        prisma.listingView.count({
          where: { createdAt: { gte: monthDate, lt: nextMonthDate } },
        }),
      ]);

      const totalViews = pageViewsCount + listingViewsCount;

      monthsResult.push({
        id: `${mYear}-${String(mIndex + 1).padStart(2, '0')}`,
        month: monthNamesUk[mIndex],
        fullName: `${monthFullNamesUk[mIndex]} ${mYear}`,
        year: mYear,
        monthNumber: mIndex + 1,
        daysCount: daysInMonth,
        cars: 0,
        views: totalViews,
        sales: 0, // Real completed sales
        submissions: submissionsCount,
        likes: likesCount,
        messages: messagesCount,
        conversionRate: totalViews > 0 ? ((submissionsCount / totalViews) * 100).toFixed(1) + '%' : '0%',
        avgDailyViews: Math.round(totalViews / daysInMonth),
        days: [], // Loaded on demand if needed
      });
    }

    return monthsResult;
  }
}

function getPageTitleFallback(path: string): string {
  if (path === '/') return 'Головна сторінка';
  if (path === '/cars') return 'Каталог автомобілів';
  if (path.startsWith('/cars/')) return 'Картка автомобіля';
  if (path === '/sell') return 'Заявка на продаж авто';
  if (path === '/vin-check') return 'Перевірка VIN-коду';
  if (path === '/contact' || path === '/contacts') return 'Контактний хаб';
  if (path === '/faq') return 'Часті запитання (FAQ)';
  if (path === '/favorites') return 'Обрані авто';
  if (path === '/compare') return 'Порівняння авто';
  if (path === '/profile') return 'Особистий кабінет';
  if (path === '/messages') return 'Внутрішній чат';
  if (path.startsWith('/admin')) return 'Адмін-панель';
  return path;
}

function formatEventTitle(action: string, label?: string | null): string {
  switch (action) {
    case 'PHONE_CLICK':
      return 'Клік на телефон відділу продажу';
    case 'TELEGRAM_CLICK':
      return 'Перехід до офіційного Telegram';
    case 'WHATSAPP_CLICK':
      return 'Перехід у WhatsApp';
    case 'VIBER_CLICK':
      return 'Перехід у Viber';
    case 'VIN_CHECK':
      return `Перевірка VIN: ${label || ''}`;
    case 'SEARCH_EXECUTE':
      return `Пошук авто: «${label || ''}»`;
    case 'SUBMISSION_SUBMIT':
      return 'Надіслано нову заявку на продаж авто';
    case 'CAR_FAVORITE':
      return 'Додано авто в обране';
    case 'CAR_LIKE':
      return 'Вподобано автомобіль';
    default:
      return label ? `${action}: ${label}` : action;
  }
}
