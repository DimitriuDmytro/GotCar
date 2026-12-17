import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { verifyToken } from '@/lib/jwt';
import { requireAdmin } from '@/lib/auth';
import { rateLimit } from '@/lib/rateLimit';
import { notifyNewSubmission } from '@/lib/telegramNotify';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, 'submission', 10, 60 * 60 * 1000);
  if (limited) return limited;

  try {
    const authHeader = req.headers.get('authorization');
    let userId: string | null = null;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const decoded = verifyToken(authHeader.substring(7));
      if (decoded) userId = decoded.id;
    }

    const body = await req.json();
    const name = body.sellerName || body.name;
    const phone = body.sellerPhone || body.phone;
    const brand = body.brand || body.brandName || body.brandId;
    const model = body.model || body.modelName || body.modelId;
    const year = Number(body.year);

    if (!name || !phone || !brand || !model || !year) {
      return NextResponse.json(
        { success: false, message: "Обов'язкові поля не заповнені (марка, модель, рік, контакти)." },
        { status: 400 }
      );
    }
    if (String(phone).replace(/\D/g, '').length < 10) {
      return NextResponse.json({ success: false, message: 'Перевірте номер телефону: у ньому замало цифр.' }, { status: 400 });
    }
    if (year < 1950 || year > new Date().getFullYear() + 1) {
      return NextResponse.json({ success: false, message: 'Перевірте рік випуску.' }, { status: 400 });
    }

    const id = 'sub_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
    const now = new Date().toISOString();
    const supabase = getSupabaseAdmin();

    // Load automatic markup settings from SiteSettings (id = 'markup_config')
    let autoMarkupEnabled = true;
    let markupUsd = 100;
    try {
      const { data: markupRow } = await supabase
        .from('SiteSettings')
        .select('*')
        .eq('id', 'markup_config')
        .maybeSingle();

      if (markupRow) {
        autoMarkupEnabled = Boolean(markupRow.showViewsToPublic);
        if (markupRow.usdToUahRate !== undefined && markupRow.usdToUahRate !== null) {
          markupUsd = Math.max(0, Number(markupRow.usdToUahRate));
        }
      }
    } catch {
      // Fallback to default +$100
    }

    const sellerPrice = Number(body.price || body.priceUsd) || 0;
    const appliedMarkupUsd = autoMarkupEnabled && sellerPrice > 0 ? markupUsd : 0;
    const finalPrice = sellerPrice + appliedMarkupUsd;

    let rawSpecs: any = {};
    if (body.specs) {
      if (typeof body.specs === 'string') {
        try {
          rawSpecs = JSON.parse(body.specs);
        } catch {
          rawSpecs = {};
        }
      } else if (typeof body.specs === 'object') {
        rawSpecs = { ...body.specs };
      }
    }
    rawSpecs.sellerPrice = sellerPrice;
    rawSpecs.markupUsd = appliedMarkupUsd;
    rawSpecs.priceWithMarkup = finalPrice;

    const { data, error } = await supabase.from('VehicleSubmissionRequest').insert({
      id,
      userId,
      name: String(name).trim(),
      phone: String(phone).trim(),
      contactMethod: body.contactMethod || 'PHONE',
      brand: String(brand).trim(),
      model: String(model).trim(),
      year,
      mileage: Number(body.mileage) || 0,
      price: finalPrice,
      city: String(body.sellerCity || body.city || '').trim(),
      vin: String(body.vin || '').trim().toUpperCase(),
      // VIN підтверджує лише менеджер після огляду, а не сама форма.
      vinVerified: false,
      vinData: body.vinData ? (typeof body.vinData === 'string' ? body.vinData : JSON.stringify(body.vinData)) : null,
      description: body.description || null,
      photos: body.photos ? (typeof body.photos === 'string' ? body.photos : JSON.stringify(body.photos)) : null,
      status: 'NEW',
      specs: JSON.stringify(rawSpecs),
      features: body.features ? (typeof body.features === 'string' ? body.features : JSON.stringify(body.features)) : null,
      createdAt: now,
      updatedAt: now,
    }).select().single();

    if (error) throw error;

    let photosCount = 0;
    try {
      const list = typeof body.photos === 'string' ? JSON.parse(body.photos) : body.photos;
      if (Array.isArray(list)) photosCount = list.length;
    } catch {}

    await notifyNewSubmission({
      name: data.name,
      phone: data.phone,
      contactMethod: data.contactMethod,
      brand: data.brand,
      model: data.model,
      year: data.year,
      mileage: data.mileage,
      sellerPrice,
      city: data.city,
      photosCount,
    });

    return NextResponse.json({ success: true, submission: { id: data.id } });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message || 'Помилка надсилання заявки.' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const denied = await requireAdmin(req);
    if (denied) return denied;

    const supabase = getSupabaseAdmin();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const limit = Number(searchParams.get('limit')) || 100;
    const page = Number(searchParams.get('page')) || 1;
    const offset = (page - 1) * limit;

    let query = supabase
      .from('VehicleSubmissionRequest')
      .select('*', { count: 'exact' });

    if (status && status !== 'ALL') {
      query = query.eq('status', status);
    }

    const { data: submissions, count, error } = await query
      .order('createdAt', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    const formatted = (submissions || []).map((sub: any) => {
      let parsedPhotos: string[] = [];
      if (typeof sub.photos === 'string') {
        try {
          const parsed = JSON.parse(sub.photos);
          parsedPhotos = Array.isArray(parsed) ? parsed : [parsed];
        } catch {
          parsedPhotos = [];
        }
      } else if (Array.isArray(sub.photos)) {
        parsedPhotos = sub.photos;
      }

      let parsedSpecs: any = {};
      if (typeof sub.specs === 'string') {
        try {
          parsedSpecs = JSON.parse(sub.specs);
        } catch {
          parsedSpecs = {};
        }
      } else if (sub.specs && typeof sub.specs === 'object') {
        parsedSpecs = sub.specs;
      }

      return {
        ...sub,
        parsedPhotos,
        parsedSpecs,
      };
    });

    return NextResponse.json({
      success: true,
      items: formatted,
      total: count || 0,
      page,
      limit,
    });

  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
