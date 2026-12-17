import { NextRequest, NextResponse } from 'next/server';
import { isSafeId } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

/** Рахує натискання на телефон і месенджери. Збій лічильника клієнт не повинен помітити. */
export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    if (isSafeId(params.id)) {
      const supabase = getSupabaseAdmin();
      const { data } = await supabase
        .from('Listing')
        .select('id, contactClicksCount')
        .eq('id', params.id)
        .maybeSingle();
      if (data) {
        await supabase
          .from('Listing')
          .update({ contactClicksCount: (data.contactClicksCount || 0) + 1 })
          .eq('id', data.id);
      }
    }
  } catch (err) {
    console.error('contact-click failed', err);
  }
  return NextResponse.json({ success: true });
}
