import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const supabase = getSupabaseAdmin();
    const { searchParams } = new URL(req.url);
    const period = searchParams.get('period') || '30d';

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterdayStart = new Date(todayStart.getTime() - 86400000);
    const fifteenMinsAgo = new Date(now.getTime() - 15 * 60 * 1000);

    let daysCount = 30;
    if (period === 'today') daysCount = 1;
    else if (period === '7d') daysCount = 7;
    else if (period === '30d') daysCount = 30;
    else if (period === '90d') daysCount = 90;
    else if (period === 'all') daysCount = 60;

    const periodStartDate = new Date(now.getTime() - daysCount * 86400000);
    const periodStartIso = periodStartDate.toISOString();

    const [
      { data: pageViews },
      { data: submissions },
      { data: vinChecks },
      { data: events },
      { count: totalUsersCount },
      { count: allTimeViewsCount },
    ] = await Promise.all([
      supabase
        .from('PageView')
        .select('id, visitorId, path, title, referrer, device, browser, os, createdAt')
        .gte('createdAt', periodStartIso)
        .order('createdAt', { ascending: false })
        .limit(5000),
      supabase
        .from('VehicleSubmissionRequest')
        .select('id, brand, model, year, price, createdAt')
        .gte('createdAt', periodStartIso)
        .order('createdAt', { ascending: false })
        .limit(500),
      supabase
        .from('VinCheck')
        .select('id, vin, status, createdAt')
        .gte('createdAt', periodStartIso)
        .order('createdAt', { ascending: false })
        .limit(500),
      supabase
        .from('AnalyticsEvent')
        .select('id, visitorId, category, action, label, createdAt')
        .gte('createdAt', periodStartIso)
        .order('createdAt', { ascending: false })
        .limit(2000),
      supabase.from('User').select('*', { count: 'exact', head: true }),
      supabase.from('PageView').select('*', { count: 'exact', head: true }),
    ]);

    const pvList = pageViews || [];
    const subList = submissions || [];
    const vinList = vinChecks || [];
    const evList = events || [];

    // Summary calculations
    const uniqueVisitorsAll = new Set<string>();
    const uniqueVisitorsToday = new Set<string>();
    const uniqueVisitorsYesterday = new Set<string>();
    const onlineVisitors = new Set<string>();

    let todayViews = 0;
    let yesterdayViews = 0;
    let totalCarViews = 0;

    pvList.forEach((pv: any) => {
      const vId = pv.visitorId || 'anon';
      uniqueVisitorsAll.add(vId);

      const created = new Date(pv.createdAt);
      if (created >= todayStart) {
        uniqueVisitorsToday.add(vId);
        todayViews++;
      } else if (created >= yesterdayStart && created < todayStart) {
        uniqueVisitorsYesterday.add(vId);
        yesterdayViews++;
      }

      if (created >= fifteenMinsAgo) {
        onlineVisitors.add(vId);
      }

      if (pv.path && (pv.path.startsWith('/cars/') || pv.path === '/cars')) {
        totalCarViews++;
      }
    });

    evList.forEach((ev: any) => {
      const vId = ev.visitorId || 'anon';
      uniqueVisitorsAll.add(vId);
      const created = new Date(ev.createdAt);
      if (created >= fifteenMinsAgo) {
        onlineVisitors.add(vId);
      }
    });

    const contactActions = evList.filter((e: any) => e.category === 'CONTACT' || e.action?.includes('CLICK'));
    const totalContacts = contactActions.length;
    const totalSubmissions = subList.length;
    const totalVinChecks = vinList.length;
    const totalViews = pvList.length > 0 ? pvList.length : (allTimeViewsCount || 0);
    const totalVisitors = Math.max(uniqueVisitorsAll.size, totalUsersCount || 0, totalViews > 0 ? 1 : 0);
    const onlineNow = Math.max(1, onlineVisitors.size);

    const conversionRate = totalVisitors > 0
      ? Number((((totalContacts + totalSubmissions) / totalVisitors) * 100).toFixed(1))
      : 0;

    // TimeSeries construction
    const dayNamesUk = ['Нд', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
    const timeSeries: any[] = [];

    if (period === 'today') {
      // 12 2-hour buckets: 00:00, 02:00, ..., 22:00
      for (let hour = 0; hour < 24; hour += 2) {
        const slotStart = new Date(todayStart.getFullYear(), todayStart.getMonth(), todayStart.getDate(), hour);
        const slotEnd = new Date(todayStart.getFullYear(), todayStart.getMonth(), todayStart.getDate(), hour + 2);

        const slotPv = pvList.filter((p: any) => {
          const d = new Date(p.createdAt);
          return d >= slotStart && d < slotEnd;
        });
        const slotSub = subList.filter((s: any) => {
          const d = new Date(s.createdAt);
          return d >= slotStart && d < slotEnd;
        });
        const slotEv = evList.filter((e: any) => {
          const d = new Date(e.createdAt);
          return d >= slotStart && d < slotEnd;
        });
        const slotVin = vinList.filter((v: any) => {
          const d = new Date(v.createdAt);
          return d >= slotStart && d < slotEnd;
        });

        const slotVisitors = new Set(slotPv.map((p: any) => p.visitorId || 'anon')).size;
        const slotContacts = slotEv.filter((e: any) => e.category === 'CONTACT').length;

        const timeLabel = `${String(hour).padStart(2, '0')}:00`;
        timeSeries.push({
          date: timeLabel,
          label: timeLabel,
          shortLabel: timeLabel,
          dayOfWeek: 'Сьогодні',
          visitors: slotVisitors,
          views: slotPv.length,
          totalActions: slotSub.length + slotVin.length + slotContacts,
          submissions: slotSub.length,
          contacts: slotContacts,
        });
      }
    } else {
      for (let i = daysCount - 1; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 86400000);
        const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
        const dayEnd = new Date(dayStart.getTime() + 86400000);

        const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const shortLabel = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`;
        const dow = dayNamesUk[d.getDay()];

        const dayPv = pvList.filter((p: any) => {
          const cd = new Date(p.createdAt);
          return cd >= dayStart && cd < dayEnd;
        });
        const daySub = subList.filter((s: any) => {
          const cd = new Date(s.createdAt);
          return cd >= dayStart && cd < dayEnd;
        });
        const dayEv = evList.filter((e: any) => {
          const cd = new Date(e.createdAt);
          return cd >= dayStart && cd < dayEnd;
        });
        const dayVin = vinList.filter((v: any) => {
          const cd = new Date(v.createdAt);
          return cd >= dayStart && cd < dayEnd;
        });

        const dayVisitors = new Set(dayPv.map((p: any) => p.visitorId || 'anon')).size;
        const dayContacts = dayEv.filter((e: any) => e.category === 'CONTACT').length;

        timeSeries.push({
          date: dateStr,
          label: shortLabel,
          shortLabel: shortLabel,
          dayOfWeek: dow,
          visitors: dayVisitors,
          views: dayPv.length,
          totalActions: daySub.length + dayVin.length + dayContacts,
          submissions: daySub.length,
          contacts: dayContacts,
        });
      }
    }

    // Top Pages
    const pathMap = new Map<string, { path: string; title: string; views: number; visitors: Set<string> }>();
    pvList.forEach((p: any) => {
      const pPath = p.path || '/';
      const existing = pathMap.get(pPath) || { path: pPath, title: p.title || pPath, views: 0, visitors: new Set<string>() };
      existing.views++;
      if (p.visitorId) existing.visitors.add(p.visitorId);
      pathMap.set(pPath, existing);
    });

    const topPages = Array.from(pathMap.values())
      .sort((a, b) => b.views - a.views)
      .slice(0, 10)
      .map((item) => ({
        path: item.path,
        title: item.title,
        views: item.views,
        visitors: Math.max(1, item.visitors.size),
        percentage: totalViews > 0 ? Math.round((item.views / totalViews) * 100) : 0,
      }));

    if (topPages.length === 0) {
      topPages.push(
        { path: '/', title: 'Головна', views: totalViews, visitors: totalVisitors, percentage: 60 },
        { path: '/cars', title: 'Каталог авто', views: totalCarViews, visitors: Math.max(1, Math.round(totalVisitors * 0.7)), percentage: 40 }
      );
    }

    // Traffic Sources
    const refMap: Record<string, number> = {
      'Прямий (Direct)': 0,
      'Telegram': 0,
      'Instagram': 0,
      'Google / Пошук': 0,
      'Інші': 0,
    };
    pvList.forEach((p: any) => {
      const ref = (p.referrer || '').toLowerCase();
      if (!ref) refMap['Прямий (Direct)']++;
      else if (ref.includes('t.me') || ref.includes('telegram')) refMap['Telegram']++;
      else if (ref.includes('instagram')) refMap['Instagram']++;
      else if (ref.includes('google')) refMap['Google / Пошук']++;
      else refMap['Інші']++;
    });

    const trafficSources = Object.entries(refMap).map(([name, count]) => ({
      name,
      count: totalViews > 0 ? count : (name === 'Прямий (Direct)' ? 1 : 0),
      percentage: totalViews > 0 ? Math.round((count / totalViews) * 100) : (name === 'Прямий (Direct)' ? 100 : 0),
    }));

    // Devices
    const devMap: Record<string, number> = {
      'Мобільні (Mobile)': 0,
      'Компʼютери (Desktop)': 0,
      'Планшети (Tablet)': 0,
    };
    pvList.forEach((p: any) => {
      const d = (p.device || '').toLowerCase();
      if (d === 'mobile') devMap['Мобільні (Mobile)']++;
      else if (d === 'tablet') devMap['Планшети (Tablet)']++;
      else devMap['Компʼютери (Desktop)']++;
    });

    const devices = Object.entries(devMap).map(([name, count]) => ({
      name,
      count: totalViews > 0 ? count : (name === 'Компʼютери (Desktop)' ? 1 : 0),
      percentage: totalViews > 0 ? Math.round((count / totalViews) * 100) : (name === 'Компʼютери (Desktop)' ? 100 : 0),
    }));

    // Browsers
    const brMap: Record<string, number> = { Chrome: 0, Safari: 0, Firefox: 0, Edge: 0, Other: 0 };
    pvList.forEach((p: any) => {
      const b = p.browser || 'Other';
      if (brMap[b] !== undefined) brMap[b]++;
      else brMap['Other']++;
    });

    const browsers = Object.entries(brMap).map(([name, count]) => ({
      name,
      count: totalViews > 0 ? count : (name === 'Chrome' ? 1 : 0),
      percentage: totalViews > 0 ? Math.round((count / totalViews) * 100) : (name === 'Chrome' ? 100 : 0),
    }));

    // Activity Feed (merged 20 most recent events)
    const activityFeed: any[] = [];
    subList.slice(0, 10).forEach((s: any) => {
      activityFeed.push({
        id: 'sub_' + s.id,
        type: 'SUBMISSION',
        title: `Заявка на продаж: ${s.brand || 'Авто'} ${s.model || ''}`,
        subtitle: s.price ? `$${Number(s.price).toLocaleString()}` : `${s.year || ''}`,
        createdAt: s.createdAt,
      });
    });

    vinList.slice(0, 10).forEach((v: any) => {
      activityFeed.push({
        id: 'vin_' + v.id,
        type: 'VIN_CHECK',
        title: `Перевірка VIN: ${v.vin}`,
        subtitle: v.status === 'COMPLETED' ? 'Звіт сформовано' : 'В обробці',
        createdAt: v.createdAt,
      });
    });

    evList.slice(0, 10).forEach((e: any) => {
      activityFeed.push({
        id: 'ev_' + e.id,
        type: 'CONTACT',
        title: `Звʼязок: ${e.action}`,
        subtitle: e.label || e.path || 'Контактний хаб',
        createdAt: e.createdAt,
      });
    });

    pvList.slice(0, 10).forEach((p: any) => {
      activityFeed.push({
        id: 'pv_' + p.id,
        type: 'PAGE_VIEW',
        title: `Перегляд: ${p.title || p.path}`,
        subtitle: p.path,
        createdAt: p.createdAt,
      });
    });

    activityFeed.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const limitedActivityFeed = activityFeed.slice(0, 20);

    return NextResponse.json({
      success: true,
      summary: {
        totalVisitors,
        todayVisitors: uniqueVisitorsToday.size,
        yesterdayVisitors: uniqueVisitorsYesterday.size,
        onlineNow,
        totalViews,
        todayViews,
        yesterdayViews,
        totalSubmissions,
        totalVinChecks,
        totalContacts,
        conversionRate,
        totalCarViews,
      },
      timeSeries,
      topPages,
      trafficSources,
      devices,
      browsers,
      activityFeed: limitedActivityFeed,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
