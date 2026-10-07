import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const supabase = getSupabaseAdmin();
    const { data: listing, error } = await supabase
      .from('Listing')
      .select('*, brand:Brand(*), model:Model(*), photos:ListingPhoto(*), videos:ListingVideo(*)')
      .eq('id', params.id)
      .maybeSingle();

    if (error || !listing) {
      return NextResponse.json({ success: false, message: 'Оголошення не знайдено.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, listing });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const supabase = getSupabaseAdmin();
    const body = await req.json();
    body.updatedAt = new Date().toISOString();

    const { data, error } = await supabase
      .from('Listing')
      .update(body)
      .eq('id', params.id)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ success: true, listing: data });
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
      .eq('id', params.id);

    if (error) throw error;
    return NextResponse.json({ success: true, message: 'Оголошення успішно видалено.' });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

