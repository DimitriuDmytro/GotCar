import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { path, referrer, userAgent, screenResolution } = body;

    const supabase = getSupabaseAdmin();
    await supabase.from('PageView').insert({
      id: 'pv_' + Math.random().toString(36).substring(2, 9),
      path: path || '/',
      referrer: referrer || null,
      userAgent: userAgent || null,
      screenResolution: screenResolution || null,
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: true }); // Analytics shouldn't fail the client
  }
}
