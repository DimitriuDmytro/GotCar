import { revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const supabase = getSupabaseAdmin();
    const { data: rows, error } = await supabase
      .from('SiteSettings')
      .select('*')
      .in('id', ['default', 'markup_config']);

    if (error) throw error;

    const defaultRow = (rows || []).find((r: any) => r.id === 'default') || (rows || [])[0] || {};
    const markupRow = (rows || []).find((r: any) => r.id === 'markup_config');

    const isAdmin = !(await requireAdmin(req));
    const settings = {
      id: 'default',
      heroTitle: defaultRow.heroTitle ?? 'Знайди автомобіль своєї мрії',
      heroSubtitle:
        defaultRow.heroSubtitle ??
        'Переглядай перевірені пропозиції та знаходь авто без зайвих складнощів.',
      usdToUahRate: Number(defaultRow.usdToUahRate) || 41.5,
      eurToUsdRate: Number(defaultRow.eurToUsdRate) || 1.08,
      showViewsToPublic: Boolean(defaultRow.showViewsToPublic),
      showLikesToPublic: Boolean(defaultRow.showLikesToPublic),
      updatedAt: defaultRow.updatedAt,
      // Націнка — внутрішнє налаштування, його бачить лише адміністратор.
      ...(isAdmin && {
        autoMarkupEnabled: markupRow ? Boolean(markupRow.showViewsToPublic) : true,
        markupUsd: markupRow?.usdToUahRate != null ? Number(markupRow.usdToUahRate) : 100,
      }),
    };

    return NextResponse.json({ success: true, settings });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const denied = await requireAdmin(req);
    if (denied) return denied;

    const supabase = getSupabaseAdmin();
    const body = await req.json();
    const now = new Date().toISOString();

    const usdRate = Number(body.usdToUahRate || body.currencyRateUsd) || 41.5;
    const markupUsd =
      body.markupUsd !== undefined && body.markupUsd !== '' ? Number(body.markupUsd) : 100;
    const autoMarkupEnabled =
      body.autoMarkupEnabled !== undefined ? Boolean(body.autoMarkupEnabled) : true;

    const { data: defaultData, error: defaultError } = await supabase
      .from('SiteSettings')
      .upsert({
        id: 'default',
        heroTitle: body.heroTitle || 'Знайди автомобіль своєї мрії',
        heroSubtitle:
          body.heroSubtitle ||
          'Переглядай перевірені пропозиції та знаходь авто без зайвих складнощів.',
        usdToUahRate: usdRate,
        eurToUsdRate: Number(body.eurToUsdRate) || 1.08,
        showViewsToPublic: Boolean(body.showViewsToPublic),
        showLikesToPublic: Boolean(body.showLikesToPublic),
        updatedAt: now,
      })
      .select()
      .single();

    if (defaultError) throw defaultError;

    const { error: markupError } = await supabase
      .from('SiteSettings')
      .upsert({
        id: 'markup_config',
        heroTitle: 'MARKUP_CONFIG',
        heroSubtitle: String(markupUsd),
        usdToUahRate: markupUsd,
        eurToUsdRate: 1.08,
        showViewsToPublic: autoMarkupEnabled,
        showLikesToPublic: false,
        updatedAt: now,
      });

    if (markupError) throw markupError;
    revalidateTag('settings');

    return NextResponse.json({
      success: true,
      settings: {
        ...defaultData,
        autoMarkupEnabled,
        markupUsd,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
