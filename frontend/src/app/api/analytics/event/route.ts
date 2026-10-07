import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { action, eventName, category, label, metadata, path, visitorId } = body;

    const forwarded = req.headers.get('x-forwarded-for');
    const ip = forwarded ? forwarded.split(',')[0].trim() : req.headers.get('x-real-ip') || null;
    const assignedVisitorId = visitorId || ('v_' + Math.random().toString(36).substring(2, 10));

    const supabase = getSupabaseAdmin();
    await supabase.from('AnalyticsEvent').insert({
      id: 'ae_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36),
      visitorId: assignedVisitorId,
      category: category || 'ENGAGEMENT',
      action: action || eventName || 'ACTION',
      label: label || null,
      metadata: metadata ? (typeof metadata === 'string' ? metadata : JSON.stringify(metadata)) : null,
      path: path || null,
      ipAddress: ip,
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: true });
  }
}
