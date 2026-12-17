import { revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const EDITABLE_COLUMNS = [
  'name', 'phone', 'contactMethod', 'brand', 'model', 'year', 'mileage', 'price', 'city', 'vin',
  'vinVerified', 'vinData', 'description', 'photos', 'status', 'adminNotes', 'createdListingId',
  'specs', 'features',
];

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const denied = await requireAdmin(req);
    if (denied) return denied;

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

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const denied = await requireAdmin(req);
    if (denied) return denied;

    const supabase = getSupabaseAdmin();
    const body = await req.json();

    const changes: Record<string, any> = { updatedAt: new Date().toISOString() };
    for (const key of EDITABLE_COLUMNS) {
      if (key in body) changes[key] = body[key];
    }

    const { data: updatedSub, error: updateError } = await supabase
      .from('VehicleSubmissionRequest')
      .update(changes)
      .eq('id', params.id)
      .select('*')
      .single();

    if (updateError) throw updateError;

    // If status was updated, sync linked Listing status
    if (body.status && updatedSub) {
      const targetId = updatedSub.createdListingId || null;
      let newListingStatus: string | null = null;
      if (body.status === 'CLOSED' || body.status === 'SOLD') {
        newListingStatus = 'SOLD';
      } else if (body.status === 'PUBLISHED') {
        newListingStatus = 'PUBLISHED';
      } else if (body.status === 'REJECTED') {
        newListingStatus = 'HIDDEN';
      }

      if (targetId && newListingStatus) {
        await supabase
          .from('Listing')
          .update({ status: newListingStatus, updatedAt: new Date().toISOString() })
          .eq('id', targetId);
        revalidateTag('listings');
      }
    }

    // If photos were updated and the submission already has an active listing, sync photos to ListingPhoto!
    if (body.photos && updatedSub?.createdListingId) {
      let photosArr: string[] = [];
      if (typeof body.photos === 'string') {
        try {
          photosArr = JSON.parse(body.photos);
        } catch {
          photosArr = [];
        }
      } else if (Array.isArray(body.photos)) {
        photosArr = body.photos;
      }

      if (photosArr.length > 0) {
        await supabase.from('ListingPhoto').delete().eq('listingId', updatedSub.createdListingId);
        const newListingPhotos = photosArr.map((url: string, index: number) => ({
          id: 'photo_' + Math.random().toString(36).substring(2, 10),
          listingId: updatedSub.createdListingId,
          url,
          isMain: index === 0,
          order: index,
        }));
        await supabase.from('ListingPhoto').insert(newListingPhotos);
        revalidateTag('listings');
      }
    }

    return NextResponse.json({ success: true, submission: updatedSub });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const denied = await requireAdmin(req);
    if (denied) return denied;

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
