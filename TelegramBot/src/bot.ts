import { Bot, Keyboard, InlineKeyboard } from 'grammy';
import { config, sanitizeLog } from './config.js';
import { GodCarApi, ListingItem } from './api.js';
import { performHealthCheck, formatHealthMessage } from './health.js';
import { formatVehiclePost, escapeHtml } from './formatter.js';
import { resolvePhotoInput, processPendingListings } from './publisher.js';

export function createBot(): Bot {
  if (!config.isTokenConfigured) {
    throw new Error('Cannot initialize Telegram Bot: TELEGRAM_BOT_TOKEN is not configured in .env');
  }

  const bot = new Bot(config.telegramBotToken);

  // Main interactive reply keyboard
  const mainMenuKeyboard = new Keyboard()
    .text('🚗 Каталог авто').text('🔍 Знайти авто')
    .row()
    .text('💰 До $25 000').text('📞 Звʼязатися')
    .resized();

  /**
   * Helper to send a vehicle post card to the user with its photo and website button
   */
  async function sendCarCard(ctx: any, car: ListingItem) {
    const { caption, keyboard, mainPhotoUrl } = formatVehiclePost(car);
    const photoInput = await resolvePhotoInput(mainPhotoUrl);

    if (photoInput) {
      await ctx.replyWithPhoto(photoInput, {
        caption,
        parse_mode: 'HTML',
        reply_markup: keyboard,
      });
    } else {
      await ctx.reply(caption, {
        parse_mode: 'HTML',
        reply_markup: keyboard,
      });
    }
  }

  /**
   * Universal vehicle search handler
   */
  async function handleCarSearch(ctx: any, rawQuery: string) {
    const query = rawQuery.trim();

    // Check if query is searching by budget (e.g. "до 25000", "до $30000", "< 20000")
    let priceTo: number | undefined;
    let textQuery = query;

    const budgetMatch = query.match(/(?:до|<|\$)?\s*(\d{4,6})/i);
    if (query.toLowerCase().includes('до') && budgetMatch) {
      priceTo = Number(budgetMatch[1]);
      textQuery = query.replace(/(?:до|<|\$)?\s*(\d{4,6})/i, '').trim();
    } else if (/^\d{4,6}$/.test(query)) {
      priceTo = Number(query);
      textQuery = '';
    }

    if (query) {
      await ctx.reply(`🔎 Шукаю автомобілі за запитом: «<b>${escapeHtml(query)}</b>»...`, { parse_mode: 'HTML' });
    }

    const results = await GodCarApi.searchListings(textQuery, { priceTo, limit: 4 });

    if (results.length > 0) {
      const heading = query
        ? `✅ Знайдено <b>${results.length}</b> ${results.length === 1 ? 'автомобіль' : 'автомобілі'} за запитом «<b>${escapeHtml(query)}</b>»:`
        : `🚗 <b>Актуальні автомобілі в наявності:</b>`;

      await ctx.reply(heading, { parse_mode: 'HTML' });

      for (const car of results) {
        await sendCarCard(ctx, car);
      }
    } else {
      let webBase = config.godcarWebUrl;
      if (!webBase || webBase.includes('localhost')) {
        webBase = 'http://127.0.0.1:3000';
      }
      const fallbackKeyboard = new InlineKeyboard().url('🌐 Відкрити весь каталог на сайті', `${webBase}/cars`);

      await ctx.reply(
        `😔 За запитом «<b>${escapeHtml(query)}</b>» зараз немає авто в наявності.\n\n🚗 <b>Ось найсвіжіші доступні пропозиції з нашого каталогу:</b>`,
        { parse_mode: 'HTML', reply_markup: fallbackKeyboard }
      );

      const freshCars = await GodCarApi.searchListings('', { limit: 2 });
      for (const car of freshCars) {
        await sendCarCard(ctx, car);
      }
    }
  }

  // Command /start
  bot.command('start', async (ctx) => {
    const welcome = [
      `👋 <b>Вітаємо в офіційному боті GodCar!</b> 🚗`,
      ``,
      `Тут ви можете миттєво знайти перевірене авто, переглянути каталог або звʼязатися з менеджером.`,
      ``,
      `💡 <b>Як знайти автомобіль?</b>`,
      `• Напишіть назву машини в чат (наприклад: <code>BMW</code>, <code>X5</code>, <code>Passat</code>, <code>Audi Q7</code>).`,
      `• Або вкажіть бюджет (наприклад: <code>до 30000</code>).`,
      `• Або скористайтеся швидкими кнопками меню нижче 👇`,
      ``,
      `🔧 <i>Для адміністратора: /health, /status, /publish</i>`,
    ].join('\n');

    await ctx.reply(welcome, {
      parse_mode: 'HTML',
      reply_markup: mainMenuKeyboard,
    });
  });

  // Command /catalog
  bot.command('catalog', async (ctx) => {
    await handleCarSearch(ctx, '');
  });

  // Command /find or /search
  bot.command(['find', 'search'], async (ctx) => {
    const text = ctx.message?.text || '';
    const query = text.replace(/^\/(find|search)\s*/i, '').trim();
    if (!query) {
      await ctx.reply('Вкажіть марку, модель або бюджет: <code>/find BMW</code>', { parse_mode: 'HTML' });
      return;
    }
    await handleCarSearch(ctx, query);
  });

  // Command /health strictly conforming to user requirements
  bot.command('health', async (ctx) => {
    try {
      const health = await performHealthCheck(bot);
      const message = formatHealthMessage(health);
      await ctx.reply(message);
    } catch (err: any) {
      console.error('❌ [/health command error]:', sanitizeLog(err.message));
      await ctx.reply('Telegram: DISCONNECTED\nGodCar API: DISCONNECTED\nChannel: DISCONNECTED');
    }
  });

  // Command /status
  bot.command('status', async (ctx) => {
    try {
      const stats = await GodCarApi.getStats();
      if (!stats) {
        await ctx.reply('⚠️ Не вдалося отримати статистику від GodCar Backend API.');
        return;
      }

      const msg = [
        `📊 <b>Статистика публікацій GodCar:</b>`,
        ``,
        `• 🚗 Опубліковано на сайті: <b>${stats.totalPublished}</b>`,
        `• 📱 Опубліковано в Telegram-канал: <b>${stats.telegramPublished}</b>`,
        `• ⏳ Очікують публікації в канал: <b>${stats.pendingCount}</b>`,
        ``,
        `Канал: <code>${config.telegramChannelId || 'Не налаштовано'}</code>`,
        `Інтервал автоперевірки: <b>${Math.round(config.pollIntervalMs / 1000)} сек.</b>`,
      ].join('\n');

      await ctx.reply(msg, { parse_mode: 'HTML' });
    } catch (err: any) {
      await ctx.reply(`⚠️ Помилка отримання статусу: ${sanitizeLog(err.message)}`);
    }
  });

  // Command /publish (manual trigger)
  bot.command('publish', async (ctx) => {
    await ctx.reply('⏳ Перевіряю наявність нових авто для публікації в канал...');
    try {
      const res = await processPendingListings(bot);
      if (res.processed === 0) {
        await ctx.reply('✅ Немає нових авто для публікації. Усі опубліковані авто вже є в каналі!');
      } else {
        await ctx.reply(
          `🎉 Публікацію завершено:\n• Оброблено: ${res.processed}\n• Успішно: ${res.succeeded}\n• Помилок: ${res.failed}`
        );
      }
    } catch (err: any) {
      await ctx.reply(`❌ Помилка під час публікації: ${sanitizeLog(err.message)}`);
    }
  });

  // Command /preview [id or slug]
  bot.command('preview', async (ctx) => {
    const text = ctx.message?.text || '';
    const parts = text.split(' ').filter(Boolean);
    let carId = parts[1];

    if (!carId) {
      const pending = await GodCarApi.getPendingListings(1);
      if (pending && pending.length > 0) {
        carId = pending[0].id;
      } else {
        await ctx.reply('Вкажіть ID або slug авто: <code>/preview [id]</code>', { parse_mode: 'HTML' });
        return;
      }
    }

    try {
      const car = await GodCarApi.getListing(carId);
      if (!car) {
        await ctx.reply(`❌ Автомобіль "${carId}" не знайдено.`);
        return;
      }

      await sendCarCard(ctx, car);
    } catch (err: any) {
      await ctx.reply(`❌ Помилка генерації превʼю: ${sanitizeLog(err.message)}`);
    }
  });

  // Natural language and keyboard buttons message listener
  bot.on('message:text', async (ctx) => {
    const text = (ctx.message?.text || '').trim();

    // Ignore commands (they are handled by bot.command)
    if (text.startsWith('/')) {
      return;
    }

    // Keyboard action: '🚗 Каталог авто'
    if (text === '🚗 Каталог авто') {
      await handleCarSearch(ctx, '');
      return;
    }

    // Keyboard action: '🔍 Знайти авто'
    if (text === '🔍 Знайти авто') {
      await ctx.reply(
        `🔍 <b>Пошук автомобіля</b>\n\nНапишіть у чат марку, модель або бажаний бюджет:\n• <code>BMW X5</code>\n• <code>Volkswagen Passat</code>\n• <code>до 30000</code>\n\nЯ одразу підберу для вас перевірені авто! 🚀`,
        { parse_mode: 'HTML' }
      );
      return;
    }

    // Keyboard action: '💰 До $25 000'
    if (text === '💰 До $25 000') {
      await handleCarSearch(ctx, 'до 25000');
      return;
    }

    // Keyboard action: '📞 Звʼязатися'
    if (text === '📞 Звʼязатися') {
      let webBase = config.godcarWebUrl;
      if (!webBase || webBase.includes('localhost')) {
        webBase = 'http://127.0.0.1:3000';
      }
      const contactKeyboard = new InlineKeyboard()
        .url('📢 Наш Telegram-канал', 'https://t.me/godcar_official')
        .row()
        .url('🌐 Офіційний сайт GotCar', webBase);

      const contactMsg = [
        `📞 <b>Контакти GodCar:</b>`,
        ``,
        `• 📱 Телефон відділу продажу: <b>+380 67 111 22 33</b>`,
        `• 💬 Офіційний канал: <b>@godcar_official</b>`,
        `• 📍 Адреса: <b>м. Київ, вул. Автомобільна, 1</b>`,
        `• ⏰ Графік роботи: <b>Щодня 09:00 - 20:00</b>`,
      ].join('\n');

      await ctx.reply(contactMsg, {
        parse_mode: 'HTML',
        reply_markup: contactKeyboard,
      });
      return;
    }

    // Any other text is treated as a car search query!
    await handleCarSearch(ctx, text);
  });

  // Error handling
  bot.catch((err) => {
    console.error('❌ [Telegram Bot Error]:', sanitizeLog(err.message || String(err)));
  });

  return bot;
}
