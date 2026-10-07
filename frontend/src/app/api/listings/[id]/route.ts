import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { verifyToken } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const supabase = getSupabaseAdmin();
    const idOrSlug = params.id;

    let query = supabase
      .from('Listing')
      .select('*, brand:Brand(*), model:Model(*), photos:ListingPhoto(*), videos:ListingVideo(*)');

    query = query.or(`id.eq.${idOrSlug},slug.eq.${idOrSlug}`);

    const { data: listing, error } = await query.maybeSingle();

    if (error || !listing) {
      return NextResponse.json({ success: false, message: 'Оголошення не знайдено.' }, { status: 404 });
    }

    // Check if requester is admin
    let isAdmin = false;
    const authHeader = req.headers.get('authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const decoded = verifyToken(authHeader.substring(7));
      if (decoded && decoded.id) {
        const { data: u } = await supabase.from('User').select('role').eq('id', decoded.id).maybeSingle();
        if (u?.role === 'ADMIN') isAdmin = true;
      }
    }

    const { data: siteSettings } = await supabase.from('SiteSettings').select('showViewsToPublic, showLikesToPublic').maybeSingle();
    const showViews = isAdmin || Boolean(siteSettings?.showViewsToPublic);
    const showLikes = isAdmin || Boolean(siteSettings?.showLikesToPublic);

    const formattedListing = {
      ...listing,
      viewsCount: showViews ? listing.viewsCount : null,
      viewersNow: showViews ? listing.viewersNow : null,
      likesCount: showLikes ? listing.likesCount : null,
      favoritesCount: showLikes ? listing.favoritesCount : null,
    };

    return NextResponse.json({ success: true, listing: formattedListing });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const supabase = getSupabaseAdmin();
    const body = await req.json();

    const photosPayload = body.photos;
    const videosPayload = body.videos;

    // Remove relations and non-column fields before updating Listing
    const updateData = { ...body };
    delete updateData.photos;
    delete updateData.videos;
    delete updateData.brand;
    delete updateData.model;
    delete updateData.id;

    updateData.updatedAt = new Date().toISOString();

    const { data: listing, error: updateError } = await supabase
      .from('Listing')
      .update(updateData)
      .or(`id.eq.${params.id},slug.eq.${params.id}`)
      .select()
      .single();

    if (updateError) throw updateError;

    const realListingId = listing.id;

    // Update photos if provided
    if (photosPayload && Array.isArray(photosPayload)) {
      await supabase.from('ListingPhoto').delete().eq('listingId', realListingId);

      const photosToInsert = photosPayload.map((p: any, idx: number) => ({
        id: 'photo_' + Math.random().toString(36).substring(2, 9) + idx,
        listingId: realListingId,
        url: typeof p === 'string' ? p : p.url,
        order: typeof p === 'object' && p.order !== undefined ? p.order : idx,
        isMain: typeof p === 'object' && p.isMain !== undefined ? p.isMain : idx === 0,
        createdAt: new Date().toISOString(),
      }));

      if (photosToInsert.length > 0) {
        await supabase.from('ListingPhoto').insert(photosToInsert);
      }
    }

    // Update videos if provided
    if (videosPayload && Array.isArray(videosPayload)) {
      await supabase.from('ListingVideo').delete().eq('listingId', realListingId);

      const videosToInsert = videosPayload.map((v: any, idx: number) => ({
        id: 'vid_' + Math.random().toString(36).substring(2, 9) + idx,
        listingId: realListingId,
        url: typeof v === 'string' ? v : v.url,
        order: idx,
        createdAt: new Date().toISOString(),
      }));

      if (videosToInsert.length > 0) {
        await supabase.from('ListingVideo').insert(videosToInsert);
      }
    }

    // Return complete updated listing
    const { data: fullListing } = await supabase
      .from('Listing')
      .select('*, brand:Brand(*), model:Model(*), photos:ListingPhoto(*), videos:ListingVideo(*)')
      .eq('id', realListingId)
      .single();

    return NextResponse.json({ success: true, listing: fullListing || listing });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from('Listing')
      .delete()
      .or(`id.eq.${params.id},slug.eq.${params.id}`);

    if (error) throw error;
    return NextResponse.json({ success: true, message: 'Оголошення успішно видалено.' });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
