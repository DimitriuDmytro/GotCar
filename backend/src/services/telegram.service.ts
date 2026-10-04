export class TelegramService {
  static async sendNewSubmissionNotification(sub: any) {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    if (!token || !chatId) {
      console.log('ℹ️ Telegram notifications: TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not configured in .env');
      return;
    }

    try {
      let specsText = '';
      if (sub.specs) {
        try {
          const sp = typeof sub.specs === 'string' ? JSON.parse(sub.specs) : sub.specs;
          const parts = [];
          if (sp.engineVolume || sp.fuelType) parts.push(`${sp.engineVolume ? sp.engineVolume + 'л' : ''} ${sp.fuelType || ''}${sp.enginePower ? ' (' + sp.enginePower + ' к.с.)' : ''}`.trim());
          if (sp.gearbox) parts.push(sp.gearbox);
          if (sp.driveType) parts.push(sp.driveType);
          if (parts.length > 0) specsText = `⚙️ <b>Характеристики:</b> ${parts.join(', ')}\n`;
        } catch {}
      }

      const text =
        `🚗 <b>НОВА ЗАЯВКА НА ПРОДАЖ АВТО В GODCAR!</b>\n\n` +
        `👤 <b>Клієнт:</b> ${sub.name}\n` +
        `📞 <b>Телефон:</b> ${sub.phone}\n` +
        `💬 <b>Канал зв'язку:</b> ${sub.contactMethod}\n` +
        `🚘 <b>Автомобіль:</b> ${sub.brand} ${sub.model} (${sub.year})\n` +
        specsText +
        `💰 <b>Бажана ціна:</b> $${sub.price?.toLocaleString()} USD\n` +
        `⏱️ <b>Пробіг:</b> ${sub.mileage?.toLocaleString()} км\n` +
        `📍 <b>Місто:</b> ${sub.city}\n` +
        `🔢 <b>VIN:</b> <code>${sub.vin || 'Не вказано'}</code>\n` +
        (sub.description ? `📝 <b>Коментар:</b> ${sub.description}\n` : '') +
        `\n` +
        `👉 <a href="http://localhost:3000/admin/submissions">Переглянути та опублікувати в адмінці</a>`;

      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [
              [
                { text: '⚡ Відкрити в адмінці', url: 'http://localhost:3000/admin/submissions' },
                { text: '📞 Зателефонувати', url: `tel:${String(sub.phone).replace(/\s+/g, '')}` },
              ],
            ],
          },
        }),
      });
      console.log('✅ Telegram notification sent successfully for submission:', sub.id);
    } catch (err: any) {
      console.error('❌ Failed to send Telegram notification:', err.message);
    }
  }

  static async sendTestNotification(token: string, chatId: string) {
    const text =
      `🔔 <b>ТЕСТОВЕ СПОВІЩЕННЯ ВІД GODCAR</b>\n\n` +
      `Бот успішно підключено до платформи GodCar!\n` +
      `Тепер ви будете миттєво отримувати сповіщення про кожну нову заявку на продаж авто.\n\n` +
      `🕒 Час: ${new Date().toLocaleString('uk-UA')}`;

    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
      }),
    });

    const data = (await res.json()) as any;
    if (!res.ok) {
      throw new Error(data.description || 'Помилка надсилання в Telegram');
    }
    return data;
  }
}
