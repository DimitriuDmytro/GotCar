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

  // Register commands in the Telegram Menu ([Меню] button next to message input)
  bot.api
    .setMyCommands([
      { command: 'start', description: '🚀 Головне меню та пошук авто' },
      { command: 'catalog', description: '🚗 Переглянути весь каталог' },
      { command: 'find', description: '🔍 Пошук (наприклад: /find BMW)' },
      { command: 'budget', description: '💰 Авто до $25 000' },
      { command: 'premium', description: '💎 Преміум авто ($40 000+)' },
      { command: 'channel', description: '📢 Офіційний канал @gotcarofficial' },
      { command: 'contact', description: '📞 Звʼязатися з менеджером' },
      { command: 'status', description: '📊 Статистика оголошень' },
      { command: 'health', description: '🩺 Перевірка зʼєднання' },
    ])
    .catch((err) => {
      console.warn('⚠️ [Telegram Bot] Could not set bot commands:', sanitizeLog(err.message));
    });

  // Main persistent reply keyboard
  const mainMenuKeyboard = new Keyboard()
    .text('🚗 Каталог авто').text('🔍 Пошук авто')
    .row()
    .text('💰 До $25 000').text('💎 Преміум $40k+')
    .row()
    .text('📢 Наш канал @gotcarofficial').text('📞 Контакти та допомога')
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
  async function handleCarSearch(
    ctx: any,
    rawQuery: string,
    extraFilters?: { priceFrom?: number; priceTo?: number }
  ) {
    const query = rawQuery.trim();

    // Check if query is searching by budget (e.g. "до 25000", "до $30000", "< 20000")
    let priceTo: number | undefined = extraFilters?.priceTo;
    let priceFrom: number | undefined = extraFilters?.priceFrom;
    let textQuery = query;

    const budgetMatch = query.match(/(?:до|<|\$)?\s*(\d{4,6})/i);
    if (query.toLowerCase().includes('до') && budgetMatch) {
      priceTo = Number(budgetMatch[1]);
      textQuery = query.replace(/(?:до|<|\$)?\s*(\d{4,6})/i, '').trim();
    } else if (/^\d{4,6}$/.test(query)) {
      priceTo = Number(query);
      textQuery = '';
    }

    if (query || priceTo || priceFrom) {
      const searchDesc = query ? `«<b>${escapeHtml(query)}</b>»` : priceFrom ? `від $${priceFrom.toLocaleString()}` : `до $${priceTo?.toLocaleString()}`;
      await ctx.reply(`🔎 Шукаю автомобілі за запитом: ${searchDesc}...`, { parse_mode: 'HTML' });
    }

    const results = await GodCarApi.searchListings(textQuery, { priceFrom, priceTo, limit: 4 });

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
        `😔 За вашим запитом зараз немає доступних авто.\n\n🚗 <b>Ось найсвіжіші доступні пропозиції з нашого каталогу:</b>`,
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
      `Тут ви можете миттєво підібрати перевірений автомобіль, переглянути свіжі пропозиції або звʼязатися з нами.`,
      ``,
      `💡 <b>Як знайти автомобіль:</b>`,
      `• Просто напишіть у чат назву машини (наприклад: <code>BMW</code>, <code>X5</code>, <code>Passat</code>, <code>Audi Q7</code>).`,
      `• Або вкажіть бюджет (наприклад: <code>до 30000</code>).`,
      `• Або скористайтеся швидкими кнопками меню нижче 👇`,
    ].join('\n');

    const inlineQuickActions = new InlineKeyboard()
      .text('🔍 BMW', 'search:BMW')
      .text('🔍 Audi', 'search:Audi')
      .text('🔍 Porsche', 'search:Porsche')
      .row()
      .text('💰 До $25k', 'search:budget25')
      .text('💎 Преміум $40k+', 'search:premium')
      .row()
      .url('📢 Канал @gotcarofficial', 'https://t.me/gotcarofficial')
      .url('📸 Instagram @gotcar.official', 'https://www.instagram.com/gotcar.official');

    await ctx.reply(welcome, {
      parse_mode: 'HTML',
      reply_markup: mainMenuKeyboard,
    });

    await ctx.reply('⚡️ <b>Швидкий вибір популярних авто:</b>', {
      parse_mode: 'HTML',
      reply_markup: inlineQuickActions,
    });
  });

  // Handle inline quick action buttons
  bot.callbackQuery(/^search:(.+)$/, async (ctx) => {
    const action = ctx.match[1];
    await ctx.answerCallbackQuery();

    if (action === 'budget25') {
      await handleCarSearch(ctx, '', { priceTo: 25000 });
    } else if (action === 'premium') {
      await handleCarSearch(ctx, '', { priceFrom: 40000 });
    } else {
      await handleCarSearch(ctx, action);
    }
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

  // Command /budget (cars up to $25k)
  bot.command('budget', async (ctx) => {
    await handleCarSearch(ctx, '', { priceTo: 25000 });
  });

  // Command /premium (cars from $40k)
  bot.command('premium', async (ctx) => {
    await handleCarSearch(ctx, '', { priceFrom: 40000 });
  });

  // Command /channel
  bot.command('channel', async (ctx) => {
    const channelKeyboard = new InlineKeyboard()
      .url('📢 Перейти в канал @gotcarofficial', 'https://t.me/gotcarofficial')
      .url('📸 Instagram @gotcar.official', 'https://www.instagram.com/gotcar.official');
    await ctx.reply(
      `📢 <b>Офіційні соцмережі GotCar:</b>\n\n• Підписуйтесь на Telegram-канал @gotcarofficial 🏎️\n• Слідкуйте за свіжими оглядами та stories в Instagram @gotcar.official 📸`,
      { parse_mode: 'HTML', reply_markup: channelKeyboard }
    );
  });

  // Command /contact
  bot.command('contact', async (ctx) => {
    let webBase = config.godcarWebUrl;
    if (!webBase || webBase.includes('localhost')) {
      webBase = 'http://127.0.0.1:3000';
    }
    const contactKeyboard = new InlineKeyboard()
      .url('📢 Наш канал @gotcarofficial', 'https://t.me/gotcarofficial')
      .url('📸 Instagram @gotcar.official', 'https://www.instagram.com/gotcar.official')
      .row()
      .url('🌐 Офіційний сайт GotCar', webBase);

    const contactMsg = [
      `📞 <b>Контакти GotCar:</b>`,
      ``,
      `• 📱 Телефон: <b>+380 67 111 22 33</b>`,
      `• 💬 Офіційний канал: <b>@gotcarofficial</b>`,
      `• 📸 Instagram: <b>@gotcar.official</b>`,
      `• 📍 Адреса: <b>м. Київ, вул. Автомобільна, 1</b>`,
      `• ⏰ Графік роботи: <b>Щодня 09:00 - 20:00</b>`,
    ].join('\n');

    await ctx.reply(contactMsg, {
      parse_mode: 'HTML',
      reply_markup: contactKeyboard,
    });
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
        `Канал: <code>${config.telegramChannelId || '@gotcarofficial'}</code>`,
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

    // Keyboard action: '🔍 Пошук авто'
    if (text === '🔍 Пошук авто' || text === '🔍 Знайти авто') {
      await ctx.reply(
        `🔍 <b>Пошук автомобіля</b>\n\nНапишіть у цей чат марку, модель або бажаний бюджет:\n• <code>BMW X5</code>\n• <code>Volkswagen Passat</code>\n• <code>Porsche</code>\n• <code>до 30000</code>\n\nЯ миттєво підберу варіанти з каталогу! 🏎️`,
        { parse_mode: 'HTML' }
      );
      return;
    }

    // Keyboard action: '💰 До $25 000'
    if (text === '💰 До $25 000') {
      await handleCarSearch(ctx, '', { priceTo: 25000 });
      return;
    }

    // Keyboard action: '💎 Преміум $40k+'
    if (text === '💎 Преміум $40k+' || text.includes('Преміум')) {
      await handleCarSearch(ctx, '', { priceFrom: 40000 });
      return;
    }

    // Keyboard action: '📢 Наш канал @gotcarofficial'
    if (text.includes('@gotcarofficial') || text.includes('Наш канал')) {
      const channelKeyboard = new InlineKeyboard().url('📢 Відкрити канал @gotcarofficial', 'https://t.me/gotcarofficial');
      await ctx.reply('📢 Переходьте та підписуйтесь на офіційний канал GotCar:\n👉 @gotcarofficial', {
        parse_mode: 'HTML',
        reply_markup: channelKeyboard,
      });
      return;
    }

    // Keyboard action: '📞 Контакти та допомога'
    if (text.includes('Контакти') || text.includes('Звʼязатися')) {
      let webBase = config.godcarWebUrl;
      if (!webBase || webBase.includes('localhost')) {
        webBase = 'http://127.0.0.1:3000';
      }
      const contactKeyboard = new InlineKeyboard()
        .url('📢 Наш канал @gotcarofficial', 'https://t.me/gotcarofficial')
        .row()
        .url('🌐 Офіційний сайт GotCar', webBase);

      const contactMsg = [
        `📞 <b>Контакти GotCar:</b>`,
        ``,
        `• 📱 Телефон відділу продажу: <b>+380 67 111 22 33</b>`,
        `• 💬 Офіційний канал: <b>@gotcarofficial</b>`,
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
