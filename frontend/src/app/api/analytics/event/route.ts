import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { eventName, category, metadata } = body;

    const supabase = getSupabaseAdmin();
    await supabase.from('AnalyticsEvent').insert({
      id: 'ae_' + Math.random().toString(36).substring(2, 9),
      eventType: eventName || 'event',
      category: category || 'general',
      metadata: metadata ? JSON.stringify(metadata) : null,
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: true });
  }
}
