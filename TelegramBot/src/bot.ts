import { Bot } from 'grammy';
import { config, sanitizeLog } from './config.js';
import { GodCarApi } from './api.js';
import { performHealthCheck, formatHealthMessage } from './health.js';
import { formatVehiclePost } from './formatter.js';
import { resolvePhotoInput, processPendingListings, publishListingToChannel } from './publisher.js';

export function createBot(): Bot {
  if (!config.isTokenConfigured) {
    throw new Error('Cannot initialize Telegram Bot: TELEGRAM_BOT_TOKEN is not configured in .env');
  }

  const bot = new Bot(config.telegramBotToken);

  // Command /start
  bot.command('start', async (ctx) => {
    const welcome = [
      `🤖 <b>GodCar Telegram Auto-Publisher Bot</b>`,
      ``,
      `Цей бот автоматично публікує нові схвалені автомобілі зі статусом <code>published</code> із платформи <b>GodCar</b> в офіційний Telegram-канал.`,
      ``,
      `📋 <b>Доступні команди:</b>`,
      `• /health — Безпечна перевірка підключення систем`,
      `• /status — Статистика оголошень та публікацій`,
      `• /publish — Миттєво перевірити та опублікувати нові авто`,
      `• /preview — Попередній перегляд посту автомобіля`,
    ].join('\n');

    await ctx.reply(welcome, { parse_mode: 'HTML' });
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
      // Pick first pending or first published car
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
    } catch (err: any) {
      await ctx.reply(`❌ Помилка генерації превʼю: ${sanitizeLog(err.message)}`);
    }
  });

  // Error handling
  bot.catch((err) => {
    console.error('❌ [Telegram Bot Error]:', sanitizeLog(err.message || String(err)));
  });

  return bot;
}
