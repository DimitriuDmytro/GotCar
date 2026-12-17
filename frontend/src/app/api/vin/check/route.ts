import { NextRequest, NextResponse } from 'next/server';
import { VinCheckService } from '@/lib/vinService';
import { verifyToken } from '@/lib/jwt';
import { rateLimit } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, 'vin', 30, 60 * 60 * 1000);
  if (limited) return limited;

  try {
    const authHeader = req.headers.get('authorization');
    let userId: string | undefined;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const decoded = verifyToken(authHeader.substring(7));
      if (decoded) userId = decoded.id;
    }

    const body = await req.json();
    const { vin, brand, model, year } = body;

    if (!vin || typeof vin !== 'string') {
      return NextResponse.json({ success: false, message: 'VIN-код обовʼязковий для перевірки.' }, { status: 400 });
    }

    const cleanVin = vin.trim().toUpperCase();
    if (cleanVin.length !== 17) {
      return NextResponse.json({ success: false, message: 'VIN-код повинен містити рівно 17 символів.' }, { status: 400 });
    }

    const result = await VinCheckService.checkVin(cleanVin, userId, {
      brand,
      model,
      year: year ? Number(year) : undefined,
    });

    return NextResponse.json({ success: true, ...result });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message || 'Помилка перевірки VIN-коду.' }, { status: 500 });
  }
}
