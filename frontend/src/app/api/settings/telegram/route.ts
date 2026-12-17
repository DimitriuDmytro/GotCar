import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const denied = await requireAdmin(req);
    if (denied) return denied;

    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from('ContactSettings')
      .select('*')
      .eq('id', 'telegram_config')
      .maybeSingle();

    const token = data?.whatsapp || process.env.TELEGRAM_BOT_TOKEN || '';
    const chatId = data?.viber || process.env.TELEGRAM_CHAT_ID || '';

    return NextResponse.json({
      success: true,
      configured: Boolean(token && chatId),
      token,
      chatId,
    });
  } catch (error: any) {
    return NextResponse.json({
      success: true,
      configured: false,
      token: '',
      chatId: '',
    });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const denied = await requireAdmin(req);
    if (denied) return denied;

    const body = await req.json();
    const supabase = getSupabaseAdmin();

    const { error } = await supabase
      .from('ContactSettings')
      .upsert({
        id: 'telegram_config',
        whatsapp: body.token || '',
        viber: body.chatId || '',
        updatedAt: new Date().toISOString(),
      });

    if (error) throw error;
    return NextResponse.json({ success: true, message: 'Налаштування збережено' });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
