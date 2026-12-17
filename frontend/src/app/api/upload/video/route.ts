import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { randomName, storeFile } from '@/lib/uploadServer';

export const dynamic = 'force-dynamic';

const VIDEO_TYPES: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'video/webm': 'webm',
};

export async function POST(req: NextRequest) {
  try {
    const denied = await requireAdmin(req);
    if (denied) return denied;

    const formData = await req.formData();
    const file = formData.get('video');

    if (!file || typeof file === 'string') {
      return NextResponse.json({ success: false, message: 'Відео файл не обрано.' }, { status: 400 });
    }

    const ext = VIDEO_TYPES[file.type];
    if (!ext) {
      return NextResponse.json({ success: false, message: 'Підтримуються відео MP4, MOV або WEBM.' }, { status: 400 });
    }

    const filename = randomName('video', ext);
    const url = await storeFile(`videos/${filename}`, Buffer.from(await file.arrayBuffer()), file.type);

    return NextResponse.json({ success: true, url, filename });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || 'Помилка завантаження відео.' },
      { status: 500 }
    );
  }
}
