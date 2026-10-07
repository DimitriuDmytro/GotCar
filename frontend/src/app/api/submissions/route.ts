import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { verifyToken } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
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

    const id = 'sub_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
    const now = new Date().toISOString();
    const supabase = getSupabaseAdmin();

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
      price: Number(body.price || body.priceUsd) || 0,
      city: String(body.sellerCity || body.city || 'Київ').trim(),
      vin: String(body.vin || '').trim().toUpperCase(),
      vinVerified: Boolean(body.vinVerified),
      vinData: body.vinData ? (typeof body.vinData === 'string' ? body.vinData : JSON.stringify(body.vinData)) : null,
      description: body.description || null,
      photos: body.photos ? (typeof body.photos === 'string' ? body.photos : JSON.stringify(body.photos)) : null,
      status: 'NEW',
      specs: body.specs ? (typeof body.specs === 'string' ? body.specs : JSON.stringify(body.specs)) : null,
      features: body.features ? (typeof body.features === 'string' ? body.features : JSON.stringify(body.features)) : null,
      createdAt: now,
      updatedAt: now,
    }).select().single();

    if (error) throw error;

    return NextResponse.json({ success: true, submission: data });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message || 'Помилка надсилання заявки.' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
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

