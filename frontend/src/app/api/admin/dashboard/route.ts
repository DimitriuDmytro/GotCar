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

    // Parallel queries from Supabase
    const [
      { count: totalCars },
      { count: activeCars },
      { count: hiddenCars },
      { count: totalUsers },
      { count: newSubmissions },
      { count: totalSubmissions },
      { count: totalFavorites },
      { count: totalMessages },
      { data: rawFavorites },
      { data: recentSubmissions },
      { data: recentAuditLogs },
    ] = await Promise.all([
      supabase.from('Listing').select('*', { count: 'exact', head: true }),
      supabase.from('Listing').select('*', { count: 'exact', head: true }).eq('status', 'PUBLISHED'),
      supabase.from('Listing').select('*', { count: 'exact', head: true }).eq('status', 'HIDDEN'),
      supabase.from('User').select('*', { count: 'exact', head: true }),
      supabase.from('VehicleSubmissionRequest').select('*', { count: 'exact', head: true }).eq('status', 'NEW'),
      supabase.from('VehicleSubmissionRequest').select('*', { count: 'exact', head: true }),
      supabase.from('Favorite').select('*', { count: 'exact', head: true }),
      supabase.from('Message').select('*', { count: 'exact', head: true }),
      supabase
        .from('Favorite')
        .select('id, createdAt, userId, listingId, Listing(id, status, title, year, priceUsd, priceUah, mileage, Brand(name), Model(name), ListingPhoto(url, isMain, order)), User(id, email, phone, role)')
        .order('createdAt', { ascending: false }),
      supabase.from('VehicleSubmissionRequest').select('*').order('createdAt', { ascending: false }).limit(5),
      supabase.from('AdminLog').select('*').order('createdAt', { ascending: false }).limit(10),
    ]);

    // Aggregate favorites by listing to show exactly which cars are in favorites
    const favMap = new Map<string, any>();
    for (const fav of rawFavorites || []) {
      if (!fav.Listing) continue;
      const listing: any = fav.Listing;
      if (!favMap.has(listing.id)) {
        const photos = (listing.ListingPhoto || []).sort(
          (a: any, b: any) => (b.isMain ? 1 : 0) - (a.isMain ? 1 : 0) || (a.order || 0) - (b.order || 0)
        );
        const mainPhoto = photos.find((p: any) => p.isMain)?.url || photos[0]?.url || null;
        favMap.set(listing.id, {
          id: listing.id,
          title: listing.title || `${listing.Brand?.name || ''} ${listing.Model?.name || ''} ${listing.year || ''}`.trim(),
          brand: listing.Brand?.name || '',
          model: listing.Model?.name || '',
          year: listing.year,
          priceUsd: listing.priceUsd,
          priceUah: listing.priceUah,
          mileage: listing.mileage,
          status: listing.status,
          photo: mainPhoto,
          favoritesCount: 0,
          users: [],
          lastFavoritedAt: fav.createdAt,
        });
      }
      const entry = favMap.get(listing.id);
      entry.favoritesCount += 1;
      const userObj: any = Array.isArray((fav as any).User) ? (fav as any).User[0] : (fav as any).User;
      if (userObj) {
        entry.users.push({
          id: userObj.id,
          email: userObj.email,
          phone: userObj.phone,
          role: userObj.role,
          favoritedAt: fav.createdAt,
        });
      }
    }
    const favoritedCars = Array.from(favMap.values()).sort((a, b) => b.favoritesCount - a.favoritesCount);

    const { data: viewsData } = await supabase.from('Listing').select('viewsCount');
    const totalViews = (viewsData || []).reduce((sum: number, item: any) => sum + (item.viewsCount || 0), 0);

    const chartData = generateChartData();
    const currentMonthData = chartData[chartData.length - 1];
    if (currentMonthData) {
      currentMonthData.cars = totalCars || 0;
      currentMonthData.views = totalViews;
      currentMonthData.submissions = totalSubmissions || 0;
      currentMonthData.likes = totalFavorites || 0;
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
        totalFavorites: totalFavorites || rawFavorites?.length || 0,
        totalFavoritedCars: favoritedCars.length,
        totalViews,
        totalMessages: totalMessages || 0,
      },
      favoritedCars,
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
