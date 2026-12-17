import { getSupabaseAdmin } from './supabaseServer';
import { SITE_URL } from './site';

/** Токен і чат зберігаються в рядку `telegram_config` таблиці ContactSettings (адмінка → Налаштування). */
export async function getTelegramConfig(): Promise<{ token: string; chatId: string }> {
  const { data } = await getSupabaseAdmin()
    .from('ContactSettings')
    .select('whatsapp, viber')
    .eq('id', 'telegram_config')
    .maybeSingle();

  return {
    token: data?.whatsapp || process.env.TELEGRAM_BOT_TOKEN || '',
    chatId: data?.viber || process.env.TELEGRAM_CHAT_ID || '',
  };
}

/** Повідомляє менеджера про нову заявку. Збій Telegram не повинен губити саму заявку. */
export async function notifyNewSubmission(sub: {
  name: string;
  phone: string;
  contactMethod?: string | null;
  brand: string;
  model: string;
  year: number;
  mileage: number;
  sellerPrice: number;
  city: string;
  photosCount: number;
}): Promise<void> {
  try {
    const { token, chatId } = await getTelegramConfig();
    if (!token || !chatId) return;

    const lines = [
      '🚗 Нова заявка на продаж',
      `${sub.brand} ${sub.model}, ${sub.year}`,
      sub.mileage ? `Пробіг: ${sub.mileage.toLocaleString('uk-UA')} км` : null,
      sub.sellerPrice ? `Ціна продавця: $${sub.sellerPrice.toLocaleString('uk-UA')}` : 'Ціна: не вказана',
      `Місто: ${sub.city}`,
      `Фото: ${sub.photosCount}`,
      '',
      `${sub.name}, ${sub.phone}${sub.contactMethod && sub.contactMethod !== 'PHONE' ? ` (${sub.contactMethod})` : ''}`,
      `${SITE_URL}/admin/submissions`,
    ].filter((l) => l !== null);

    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: lines.join('\n'), disable_web_page_preview: true }),
      signal: AbortSignal.timeout(5000),
    });
  } catch (err: any) {
    console.error('Telegram notification failed:', err?.name || 'error');
  }
}
