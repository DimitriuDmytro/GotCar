import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { verifyToken } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

function generateChartData() {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  const monthNamesUk = ['Січ', 'Лют', 'Бер', 'Кві', 'Тра', 'Чер', 'Лип', 'Сер', 'Вер', 'Жов', 'Лис', 'Гру'];
  const monthFullNamesUk = [
    'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
    'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'
  ];
  const dayNamesUk = ['Нд', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  const dayNamesFullUk = ['Неділя', 'Понеділок', 'Вівторок', 'Середа', 'Четвер', 'Пʼятниця', 'Субота'];

  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(currentYear, currentMonth - i, 1);
    const year = d.getFullYear();
    const mIdx = d.getMonth();
    const daysInMonth = new Date(year, mIdx + 1, 0).getDate();

    const days = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const dayDate = new Date(year, mIdx, day);
      const dow = dayDate.getDay();
      days.push({
        day,
        date: `${year}-${String(mIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        dayOfWeek: dayNamesUk[dow],
        dayOfWeekFull: dayNamesFullUk[dow],
        isWeekend: dow === 0 || dow === 6,
        views: 0,
        sales: 0,
        submissions: 0,
        likes: 0,
        messages: 0,
      });
    }

    months.push({
      id: `${year}-${String(mIdx + 1).padStart(2, '0')}`,
      month: monthNamesUk[mIdx],
      fullName: `${monthFullNamesUk[mIdx]} ${year}`,
      year,
      monthNumber: mIdx + 1,
      daysCount: daysInMonth,
      cars: 0,
      views: 0,
      sales: 0,
      submissions: 0,
      likes: 0,
      messages: 0,
      conversionRate: '0%',
      avgDailyViews: 0,
      days,
    });
  }

  return months;
}

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ success: false, message: 'Не авторизовано.' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json({ success: false, message: 'Сесія недійсна.' }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();

    // Verify user has ADMIN role
    const { data: user, error: userError } = await supabase
      .from('User')
      .select('role')
      .eq('id', decoded.id)
      .maybeSingle();

    if (userError || !user || user.role !== 'ADMIN') {
      return NextResponse.json({ success: false, message: 'Доступ заборонено (потрібні права ADMIN).' }, { status: 403 });
    }

    // Parallel counts from Supabase
    const [
      { count: totalCars },
      { count: activeCars },
      { count: hiddenCars },
      { count: totalUsers },
      { count: newSubmissions },
      { count: totalSubmissions },
      { count: totalLikes },
      { count: totalFavorites },
      { count: totalMessages },
      { data: recentSubmissions },
      { data: recentAuditLogs },
    ] = await Promise.all([
      supabase.from('Listing').select('*', { count: 'exact', head: true }),
      supabase.from('Listing').select('*', { count: 'exact', head: true }).eq('status', 'PUBLISHED'),
      supabase.from('Listing').select('*', { count: 'exact', head: true }).eq('status', 'HIDDEN'),
      supabase.from('User').select('*', { count: 'exact', head: true }),
      supabase.from('VehicleSubmissionRequest').select('*', { count: 'exact', head: true }).eq('status', 'NEW'),
      supabase.from('VehicleSubmissionRequest').select('*', { count: 'exact', head: true }),
      supabase.from('Like').select('*', { count: 'exact', head: true }),
      supabase.from('Favorite').select('*', { count: 'exact', head: true }),
      supabase.from('Message').select('*', { count: 'exact', head: true }),
      supabase.from('VehicleSubmissionRequest').select('*').order('createdAt', { ascending: false }).limit(5),
      supabase.from('AdminLog').select('*').order('createdAt', { ascending: false }).limit(10),
    ]);

    const { data: viewsData } = await supabase.from('Listing').select('viewsCount');
    const totalViews = (viewsData || []).reduce((sum: number, item: any) => sum + (item.viewsCount || 0), 0);

    const chartData = generateChartData();
    const currentMonthData = chartData[chartData.length - 1];
    if (currentMonthData) {
      currentMonthData.cars = totalCars || 0;
      currentMonthData.views = totalViews;
      currentMonthData.submissions = totalSubmissions || 0;
      currentMonthData.likes = totalLikes || 0;
      currentMonthData.messages = totalMessages || 0;
    }

    return NextResponse.json({
      success: true,
      metrics: {
        totalCars: totalCars || 0,
        activeCars: activeCars || 0,
        hiddenCars: hiddenCars || 0,
        totalUsers: totalUsers || 0,
        newSubmissions: newSubmissions || 0,
        totalSubmissions: totalSubmissions || 0,
        totalLikes: totalLikes || 0,
        totalFavorites: totalFavorites || 0,
        totalViews,
        totalMessages: totalMessages || 0,
      },
      recentSubmissions: (recentSubmissions || []).map((sub: any) => {
        let parsedPhotos: string[] = [];
        if (typeof sub.photos === 'string') {
          try {
            const p = JSON.parse(sub.photos);
            parsedPhotos = Array.isArray(p) ? p : [p];
          } catch {
            parsedPhotos = [];
          }
        } else if (Array.isArray(sub.photos)) {
          parsedPhotos = sub.photos;
        }
        return {
          ...sub,
          parsedPhotos,
        };
      }),
      recentAuditLogs: recentAuditLogs || [],
      chartData,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
