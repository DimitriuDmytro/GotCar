import { revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('ContactSettings')
      .select('*')
      .eq('id', 'default')
      .maybeSingle();

    if (error) throw error;

    return NextResponse.json({ success: true, settings: data });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const denied = await requireAdmin(req);
    if (denied) return denied;

    const supabase = getSupabaseAdmin();
    const body = await req.json();
    const now = new Date().toISOString();

    const { data, error } = await supabase
      .from('ContactSettings')
      .upsert({
        id: 'default',
        phone: body.phone,
        whatsapp: body.whatsapp,
        viber: body.viber,
        telegram: body.telegram,
        instagram: body.instagram,
        threads: body.threads,
        email: body.email,
        address: body.address,
        workingHours: body.workingHours,
        updatedAt: now,
      })
      .select()
      .single();

    if (error) throw error;
    revalidateTag('settings');
    return NextResponse.json({ success: true, settings: data });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
