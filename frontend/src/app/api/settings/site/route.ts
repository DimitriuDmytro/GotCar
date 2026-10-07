import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('SiteSettings')
      .select('*')
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    return NextResponse.json({ success: true, settings: data });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const supabase = getSupabaseAdmin();
    const body = await req.json();
    const now = new Date().toISOString();

    const { data, error } = await supabase
      .from('SiteSettings')
      .upsert({
        id: 'default',
        heroTitle: body.heroTitle,
        heroSubtitle: body.heroSubtitle,
        metaTitle: body.metaTitle,
        metaDescription: body.metaDescription,
        currencyRateUsd: body.currencyRateUsd || body.usdToUahRate,
        currencyRateEur: body.currencyRateEur,
        usdToUahRate: body.usdToUahRate || body.currencyRateUsd || 41.5,
        showViewsToPublic: Boolean(body.showViewsToPublic),
        showLikesToPublic: Boolean(body.showLikesToPublic),
        maintenanceMode: Boolean(body.maintenanceMode),
        announcementText: body.announcementText,
        announcementActive: Boolean(body.announcementActive),
        updatedAt: now,
      })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ success: true, settings: data });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

