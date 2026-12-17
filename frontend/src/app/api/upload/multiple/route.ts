import { NextRequest, NextResponse } from 'next/server';
import { rateLimit } from '@/lib/rateLimit';
import { storeImage } from '@/lib/uploadServer';

export const dynamic = 'force-dynamic';

const MAX_FILES = 10;
const MAX_FILE_BYTES = 15 * 1024 * 1024;

/** Відкритий для гостей: форма «Продати авто» працює без реєстрації. */
export async function POST(req: NextRequest) {
  // Клієнт надсилає фото пачками по 2, тож 40 фото — це 20 запитів.
  const limited = rateLimit(req, 'upload', 80, 10 * 60 * 1000);
  if (limited) return limited;

  try {
    const formData = await req.formData();
    const files = formData
      .getAll('photos')
      .filter((f): f is File => typeof f !== 'string' && typeof f.arrayBuffer === 'function');

    if (files.length === 0) {
      return NextResponse.json({ success: false, message: 'Файли не передано для завантаження.' }, { status: 400 });
    }
    if (files.length > MAX_FILES) {
      return NextResponse.json({ success: false, message: `За один раз можна надіслати до ${MAX_FILES} фото.` }, { status: 400 });
    }

    const urls: string[] = [];
    let lastError = '';

    for (const file of files) {
      if (file.size > MAX_FILE_BYTES) {
        lastError = 'Фото завелике. Максимум 15 МБ.';
        continue;
      }
      try {
        urls.push(await storeImage(Buffer.from(await file.arrayBuffer())));
      } catch (err: any) {
        lastError = err?.message || 'Помилка завантаження фотографій.';
        console.error('Photo upload failed:', lastError);
      }
    }

    if (urls.length === 0) {
      return NextResponse.json({ success: false, message: lastError }, { status: 400 });
    }

    return NextResponse.json({ success: true, urls });
  } catch (error: any) {
    console.error('Upload multiple error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Помилка завантаження фотографій.' },
      { status: 500 }
    );
  }
}
