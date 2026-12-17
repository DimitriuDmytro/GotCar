import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { verifyToken } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ success: true, items: [] });
    }

    const decoded = verifyToken(authHeader.substring(7));
    if (!decoded) {
      return NextResponse.json({ success: true, items: [] });
    }

    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from('SavedSearch')
      .select('*')
      .eq('userId', decoded.id)
      .order('createdAt', { ascending: false });

    const items = (data || []).map((s: any) => {
      let parsedCriteria: Record<string, string> = {};
      try {
        parsedCriteria = (typeof s.criteria === 'string' ? JSON.parse(s.criteria) : s.criteria) || {};
      } catch {}
      return { ...s, parsedCriteria };
    });
    return NextResponse.json({ success: true, items });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ success: false, message: 'Необхідно авторизуватися.' }, { status: 401 });
    }

    const decoded = verifyToken(authHeader.substring(7));
    if (!decoded) {
      return NextResponse.json({ success: false, message: 'Сесія недійсна.' }, { status: 401 });
    }

    const body = await req.json();
    const { name, criteria } = body;

    const supabase = getSupabaseAdmin();
    const id = 'search_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
    const now = new Date().toISOString();

    const { data, error } = await supabase
      .from('SavedSearch')
      .insert({
        id,
        userId: decoded.id,
        name: name || 'Збережений пошук',
        criteria: typeof criteria === 'string' ? criteria : JSON.stringify(criteria || {}),
        notifyEmail: true,
        notifyPush: true,
        createdAt: now,
      })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ success: true, savedSearch: data });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
