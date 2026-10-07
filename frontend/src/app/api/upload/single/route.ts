import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = (formData.get('photo') || formData.get('file')) as File | null;

    if (!file || typeof file === 'string' || !file.arrayBuffer) {
      return NextResponse.json(
        { success: false, message: 'Файл не обрано.' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    try {
      const { data: buckets } = await supabase.storage.listBuckets();
      const hasUploads = buckets?.some((b: any) => b.name === 'uploads');
      if (!hasUploads) {
        await supabase.storage.createBucket('uploads', { public: true });
      }
    } catch {}

    const buffer = Buffer.from(await file.arrayBuffer());
    const rawExt = file.name ? file.name.split('.').pop() || 'jpg' : 'jpg';
    const ext = rawExt.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    const filename = `car_${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${ext}`;
    const storagePath = `cars/${filename}`;

    let fileUrl: string;

    try {
      const { error: uploadError } = await supabase.storage
        .from('uploads')
        .upload(storagePath, buffer, {
          contentType: file.type || 'image/jpeg',
          upsert: true,
        });

      if (uploadError) {
        fileUrl = `data:${file.type || 'image/jpeg'};base64,${buffer.toString('base64')}`;
      } else {
        const { data: publicUrlData } = supabase.storage
          .from('uploads')
          .getPublicUrl(storagePath);
        fileUrl = publicUrlData.publicUrl;
      }
    } catch {
      fileUrl = `data:${file.type || 'image/jpeg'};base64,${buffer.toString('base64')}`;
    }

    return NextResponse.json({
      success: true,
      url: fileUrl,
      filename,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || 'Помилка завантаження файлу.' },
      { status: 500 }
    );
  }
}
