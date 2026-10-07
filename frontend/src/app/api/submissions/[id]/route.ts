import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('VehicleSubmissionRequest')
      .select('*')
      .eq('id', params.id)
      .single();

    if (error || !data) {
      return NextResponse.json({ success: false, message: 'Заявку не знайдено.' }, { status: 404 });
    }

    let parsedPhotos: string[] = [];
    if (typeof data.photos === 'string') {
      try {
        const parsed = JSON.parse(data.photos);
        parsedPhotos = Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        parsedPhotos = [];
      }
    } else if (Array.isArray(data.photos)) {
      parsedPhotos = data.photos;
    }

    let parsedSpecs: any = {};
    if (typeof data.specs === 'string') {
      try {
        parsedSpecs = JSON.parse(data.specs);
      } catch {
        parsedSpecs = {};
      }
    } else if (data.specs && typeof data.specs === 'object') {
      parsedSpecs = data.specs;
    }

    return NextResponse.json({
      success: true,
      submission: {
        ...data,
        parsedPhotos,
        parsedSpecs,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}


export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from('VehicleSubmissionRequest')
      .delete()
      .eq('id', params.id);

    if (error) throw error;

    return NextResponse.json({ success: true, message: 'Заявку успішно видалено.' });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
