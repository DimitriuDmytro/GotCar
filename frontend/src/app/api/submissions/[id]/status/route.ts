import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = getSupabaseAdmin();
    const body = await req.json();
    const { status, adminNotes } = body;

    const now = new Date().toISOString();
    const updateData: any = { updatedAt: now };
    if (status) updateData.status = status;
    if (adminNotes !== undefined) updateData.adminNotes = adminNotes;

    const { data, error } = await supabase
      .from('VehicleSubmissionRequest')
      .update(updateData)
      .eq('id', params.id)
      .select()
      .single();

    if (error) throw error;

    // Synchronize the linked Listing status when submission status changes
    if (status && data) {
      let targetListingId: string | null = data.createdListingId || null;

      if (!targetListingId && data.vin && String(data.vin).trim() !== '' && data.vin !== 'UNKNOWN') {
        const { data: vinListing } = await supabase
          .from('Listing')
          .select('id')
          .eq('vin', String(data.vin).trim().toUpperCase())
          .maybeSingle();
        if (vinListing?.id) {
          targetListingId = vinListing.id;
        }
      }

      if (!targetListingId && data.brand && data.model && data.year) {
        const { data: fallbackListing } = await supabase
          .from('Listing')
          .select('id')
          .eq('year', Number(data.year))
          .ilike('title', `%${String(data.model).trim()}%`)
          .order('createdAt', { ascending: false })
          .limit(1)
          .maybeSingle();
        if (fallbackListing?.id) {
          targetListingId = fallbackListing.id;
        }
      }

      if (targetListingId) {
        // Save createdListingId on submission if it was missing
        if (!data.createdListingId) {
          await supabase
            .from('VehicleSubmissionRequest')
            .update({ createdListingId: targetListingId })
            .eq('id', data.id);
          data.createdListingId = targetListingId;
        }

        let newListingStatus: string | null = null;
        if (status === 'CLOSED' || status === 'SOLD') {
          newListingStatus = 'SOLD';
        } else if (status === 'PUBLISHED') {
          newListingStatus = 'PUBLISHED';
        } else if (status === 'REJECTED') {
          newListingStatus = 'HIDDEN';
        }

        if (newListingStatus) {
          await supabase
            .from('Listing')
            .update({ status: newListingStatus, updatedAt: now })
            .eq('id', targetListingId);
        }
      }
    }

    return NextResponse.json({ success: true, submission: data });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
