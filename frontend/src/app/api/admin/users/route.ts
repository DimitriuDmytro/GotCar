import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { verifyToken } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ success: false, message: 'Не авторизовано.' }, { status: 401 });
    }

    const decoded = verifyToken(authHeader.substring(7));
    if (!decoded) {
      return NextResponse.json({ success: false, message: 'Сесія недійсна.' }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();
    const { data: adminUser } = await supabase
      .from('User')
      .select('role')
      .eq('id', decoded.id)
      .maybeSingle();

    if (!adminUser || adminUser.role !== 'ADMIN') {
      return NextResponse.json({ success: false, message: 'Доступ заборонено.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    // Кома й дужки мають особливе значення у фільтрі .or()
    const search = searchParams.get('search')?.replace(/[,()*%"\\]/g, ' ').trim();
    const limit = Number(searchParams.get('limit')) || 50;
    const page = Number(searchParams.get('page')) || 1;
    const offset = (page - 1) * limit;

    let query = supabase
      .from('User')
      .select(
        'id, email, phone, role, status, isEmailVerified, isPhoneVerified, createdAt, updatedAt, profile:UserProfile(*), submissions:VehicleSubmissionRequest(*)',
        { count: 'exact' }
      );

    if (search) {
      query = query.or(`email.ilike.%${search}%,phone.ilike.%${search}%`);
    }

    const { data: users, count, error } = await query
      .order('createdAt', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    const formatted = (users || []).map((u) => ({
      ...u,
      profile: Array.isArray(u.profile) ? u.profile[0] : u.profile,
      submissionsCount: Array.isArray(u.submissions) ? u.submissions.length : 0,
      sellingCars: (u.submissions || []).map((s: any) => ({
        ...s,
        title: `${s.brand || ''} ${s.model || ''} (${s.year || ''})`.trim() || s.title || 'Автомобіль',
        price: s.price || s.expectedPrice || 0,
      })),
    }));

    const sellersCount = formatted.filter((u) => u.submissionsCount > 0).length;

    return NextResponse.json({
      success: true,
      items: formatted,
      total: count || 0,
      counts: {
        all: count || 0,
        sellers: sellersCount,
        buyers: Math.max(0, (count || 0) - sellersCount),
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
