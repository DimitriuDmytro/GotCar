import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Bot, InputFile } from 'grammy';
import { GodCarApi, ListingItem } from './api.js';
import { config, sanitizeLog } from './config.js';
import { formatVehiclePost } from './formatter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Resolves a car photo into a GrammY InputFile or string, handling local disk files,
 * relative backend upload paths, or remote URLs.
 */
export async function resolvePhotoInput(photoUrl: string | null): Promise<InputFile | string | null> {
  if (!photoUrl) return null;

  try {
    // 1. Check if the photo is stored in the local uploads directory
    const filename = photoUrl.split('/').pop()?.split('?')[0];
    if (filename) {
      // Possible upload paths: ../uploads or ../../uploads
      const candidates = [
        path.resolve(process.cwd(), 'uploads', filename),
        path.resolve(process.cwd(), '..', 'uploads', filename),
        path.resolve(__dirname, '..', '..', 'uploads', filename),
      ];

      for (const candidate of candidates) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          const buffer = fs.readFileSync(candidate);
          return new InputFile(buffer, filename);
        }
      }
    }

    // 2. Build full HTTP URL
    const fullUrl = photoUrl.startsWith('http://') || photoUrl.startsWith('https://')
      ? photoUrl
      : `${config.godcarApiUrl}${photoUrl.startsWith('/') ? '' : '/'}${photoUrl}`;

    // 3. For localhost/internal URLs, fetch locally to send binary buffer to Telegram
    const isLocalhost = fullUrl.includes('localhost') || fullUrl.includes('127.0.0.1');
    if (isLocalhost) {
      const res = await fetch(fullUrl, { signal: AbortSignal.timeout(6000) });
      if (res.ok) {
        const arrayBuf = await res.arrayBuffer();
        return new InputFile(Buffer.from(arrayBuf), filename || 'car.jpg');
      }
    }

    // 4. Return URL directly for public web links
    return fullUrl;
  } catch (err: any) {
    console.warn(`⚠️ [Publisher] Could not read photo locally (${photoUrl}):`, sanitizeLog(err.message));
    return null;
  }
}

/**
 * Publishes a single car listing to the configured Telegram channel
 */
export async function publishListingToChannel(
  bot: Bot,
  car: ListingItem,
  channelId: string = config.telegramChannelId
): Promise<{ success: boolean; messageId?: number; error?: string }> {
  const { caption, keyboard, mainPhotoUrl } = formatVehiclePost(car);

  try {
    const photoInput = await resolvePhotoInput(mainPhotoUrl);
    let sentMessage: any;

    if (photoInput) {
      // Send photo post with caption and inline button
      sentMessage = await bot.api.sendPhoto(channelId, photoInput, {
        caption,
        parse_mode: 'HTML',
        reply_markup: keyboard,
      });
    } else {
      // Fallback: Send formatted text message with inline button
      sentMessage = await bot.api.sendMessage(channelId, caption, {
        parse_mode: 'HTML',
        reply_markup: keyboard,
      });
    }

    const messageId = sentMessage.message_id;

    // Immediately mark listing as published in GodCar backend database
    const marked = await GodCarApi.markPublished(car.id, messageId);
    if (!marked) {
      console.warn(`⚠️ [Publisher] Car ${car.id} was sent to TG, but failed to mark in backend!`);
    }

    console.log(`✅ [Publisher] Published "${car.title || car.id}" to Telegram channel (msg #${messageId})`);
    return { success: true, messageId };
  } catch (err: any) {
    const safeError = sanitizeLog(err.message || 'Unknown send error');
    console.error(`❌ [Publisher] Failed to publish car ${car.id}:`, safeError);
    return { success: false, error: safeError };
  }
}

/**
 * Processes pending published listings and publishes them to the Telegram channel.
 * Guarantees no duplicates by filtering for status 'PUBLISHED' and isTelegramPublished: false.
 */
export async function processPendingListings(bot: Bot): Promise<{
  processed: number;
  succeeded: number;
  failed: number;
}> {
  if (!config.isTokenConfigured || !config.isChannelConfigured) {
    return { processed: 0, succeeded: 0, failed: 0 };
  }

  const pendingCars = await GodCarApi.getPendingListings(20);
  if (pendingCars.length === 0) {
    return { processed: 0, succeeded: 0, failed: 0 };
  }

  console.log(`📋 [Publisher] Found ${pendingCars.length} pending published cars for Telegram channel.`);

  let succeeded = 0;
  let failed = 0;

  for (const car of pendingCars) {
    // Double-check protection against duplicate publishing
    if (car.isTelegramPublished) {
      continue;
    }

    const result = await publishListingToChannel(bot, car);
    if (result.success) {
      succeeded++;
    } else {
      failed++;
    }

    // Delay 2 seconds between posts to respect Telegram flood rate limits
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  return { processed: pendingCars.length, succeeded, failed };
}
