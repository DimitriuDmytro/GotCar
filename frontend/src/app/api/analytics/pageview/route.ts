import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { path, title, referrer, userAgent, device, browser, os, visitorId } = body;

    const forwarded = req.headers.get('x-forwarded-for');
    const ip = forwarded ? forwarded.split(',')[0].trim() : req.headers.get('x-real-ip') || null;

    const assignedVisitorId = visitorId || ('v_' + Math.random().toString(36).substring(2, 10));

    const supabase = getSupabaseAdmin();
    await supabase.from('PageView').insert({
      id: 'pv_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36),
      visitorId: assignedVisitorId,
      path: path || '/',
      title: title || 'GotCar',
      referrer: referrer || null,
      device: device || 'desktop',
      browser: browser || 'Other',
      os: os || 'Other',
      ipAddress: ip,
      userAgent: userAgent || req.headers.get('user-agent') || null,
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: true }); // Analytics shouldn't fail the client
  }
}
