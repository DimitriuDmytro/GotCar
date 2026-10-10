import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const files = formData.getAll('photos') as File[];

    if (!files || files.length === 0) {
      return NextResponse.json(
        { success: false, message: 'Файли не передано для завантаження.' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    // Ensure bucket 'uploads' exists
    try {
      const { data: buckets } = await supabase.storage.listBuckets();
      const hasUploads = buckets?.some((b: any) => b.name === 'uploads');
      if (!hasUploads) {
        await supabase.storage.createBucket('uploads', {
          public: true,
          fileSizeLimit: 20971520, // 20MB
        });
      }
    } catch (bErr) {
      console.warn('Storage bucket check warning:', bErr);
    }

    const urls: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (typeof file === 'string' || !file.arrayBuffer) continue;

      let buffer = Buffer.from(await file.arrayBuffer());
      const rawExt = file.name ? file.name.split('.').pop() || 'jpg' : 'jpg';
      let ext = rawExt.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
      let contentType = file.type || 'image/jpeg';

      // Automatic server-side conversion from HEIC / HEIF to JPEG
      const isHeic =
        ext === 'heic' ||
        ext === 'heif' ||
        contentType.toLowerCase().includes('heic') ||
        contentType.toLowerCase().includes('heif') ||
        (buffer.length > 12 && buffer.toString('ascii', 4, 12).includes('ftyp'));

      if (isHeic) {
        try {
          const convert = require('heic-convert');
          const convertedBuffer = await convert({
            buffer,
            format: 'JPEG',
            quality: 0.88,
          });
          buffer = Buffer.from(convertedBuffer);
          ext = 'jpg';
          contentType = 'image/jpeg';
        } catch (convErr: any) {
          console.warn('Server HEIC to JPEG conversion error:', convErr?.message || convErr);
        }
      }

      const filename = `car_${Date.now()}_${Math.random().toString(36).substring(2, 9)}_${i}.${ext}`;
      const storagePath = `cars/${filename}`;

      try {
        const { error: uploadError } = await supabase.storage
          .from('uploads')
          .upload(storagePath, buffer, {
            contentType,
            upsert: true,
          });

        if (uploadError) {
          console.warn('Supabase storage upload error, fallback to data-uri:', uploadError.message);
          // Graceful fallback to data URI so client submission never breaks
          urls.push(`data:${contentType};base64,${buffer.toString('base64')}`);
        } else {
          const { data: publicUrlData } = supabase.storage
            .from('uploads')
            .getPublicUrl(storagePath);
          urls.push(publicUrlData.publicUrl);
        }
      } catch (uploadCatch) {
        console.warn('Upload catch, fallback to data-uri:', uploadCatch);
        urls.push(`data:${contentType};base64,${buffer.toString('base64')}`);
      }
    }

    return NextResponse.json({
      success: true,
      urls,
    });
  } catch (error: any) {
    console.error('Upload multiple error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Помилка завантаження фотографій.' },
      { status: 500 }
    );
  }
}
