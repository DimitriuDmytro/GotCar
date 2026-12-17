import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { storeImage } from '@/lib/uploadServer';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const denied = await requireAdmin(req);
    if (denied) return denied;

    const formData = await req.formData();
    const file = formData.get('photo') || formData.get('file');

    if (!file || typeof file === 'string') {
      return NextResponse.json({ success: false, message: 'Файл не обрано.' }, { status: 400 });
    }

    const url = await storeImage(Buffer.from(await file.arrayBuffer()));
    return NextResponse.json({ success: true, url, filename: url.split('/').pop() });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || 'Помилка завантаження файлу.' },
      { status: 500 }
    );
  }
}
