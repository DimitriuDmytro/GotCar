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
    const {
      brandId,
      modelId,
      year,
      mileage,
      priceUsd,
      vin,
      licensePlate,
      fuelType,
      transmission,
      driveTrain,
      color,
      description,
      sellerName,
      sellerPhone,
      sellerCity,
      photos,
    } = body;

    if (!brandId || !modelId || !year || !sellerPhone || !sellerName) {
      return NextResponse.json(
        { success: false, message: "Обов'язкові поля не заповнені (марка, модель, рік, контакти)." },
        { status: 400 }
      );
    }

    const id = 'sub_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase.from('VehicleSubmissionRequest').insert({
      id,
      userId,
      brandId,
      modelId,
      year: Number(year),
      mileage: Number(mileage) || 0,
      priceUsd: Number(priceUsd) || 0,
      vin: vin?.trim()?.toUpperCase() || null,
      licensePlate: licensePlate?.trim()?.toUpperCase() || null,
      fuelType: fuelType || 'Бензин',
      transmission: transmission || 'Автомат',
      driveTrain: driveTrain || 'Передній',
      color: color || null,
      description: description || null,
      sellerName: sellerName.trim(),
      sellerPhone: sellerPhone.trim(),
      sellerCity: sellerCity?.trim() || null,
      photos: photos ? JSON.stringify(photos) : null,
      status: 'PENDING',
      updatedAt: new Date().toISOString(),
    }).select().single();

    if (error) throw error;

    return NextResponse.json({ success: true, submission: data });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message || 'Помилка надсилання заявки.' }, { status: 500 });
  }
}
