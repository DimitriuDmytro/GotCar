import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('video') as File | null;

    if (!file || typeof file === 'string' || !file.arrayBuffer) {
      return NextResponse.json(
        { success: false, message: 'Відео файл не обрано.' },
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
    const rawExt = file.name ? file.name.split('.').pop() || 'mp4' : 'mp4';
    const ext = rawExt.toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp4';
    const filename = `video_${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${ext}`;
    const storagePath = `videos/${filename}`;

    const { error: uploadError } = await supabase.storage
      .from('uploads')
      .upload(storagePath, buffer, {
        contentType: file.type || 'video/mp4',
        upsert: true,
      });

    if (uploadError) {
      return NextResponse.json(
        { success: false, message: uploadError.message },
        { status: 500 }
      );
    }

    const { data: publicUrlData } = supabase.storage
      .from('uploads')
      .getPublicUrl(storagePath);

    return NextResponse.json({
      success: true,
      url: publicUrlData.publicUrl,
      filename,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || 'Помилка завантаження відео.' },
      { status: 500 }
    );
  }
}
