import { revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { isSafeId, notFound, requireAdmin } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const denied = await requireAdmin(req);
    if (denied) return denied;
    if (!isSafeId(params.id)) return notFound('Оголошення не знайдено.');

    const { data, error } = await getSupabaseAdmin()
      .from('Listing')
      .update({ status: 'PUBLISHED', updatedAt: new Date().toISOString() })
      .or(`id.eq.${params.id},slug.eq.${params.id}`)
      .select()
      .single();

    if (error) throw error;
    revalidateTag('listings');
    return NextResponse.json({ success: true, listing: data });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
