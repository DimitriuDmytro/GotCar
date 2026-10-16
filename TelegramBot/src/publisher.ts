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
 * Resolves a car photo into an InputFile or URL string
 */
export async function resolvePhotoInput(photoUrl: string | null): Promise<InputFile | string | null> {
  if (!photoUrl) return null;

  try {
    // 1. Check if the photo is stored in a local uploads directory
    const filename = photoUrl.split('/').pop()?.split('?')[0];
    if (filename) {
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

    // 2. Return URL directly for remote web links (e.g. Supabase storage)
    if (photoUrl.startsWith('http://') || photoUrl.startsWith('https://')) {
      return photoUrl;
    }

    // 3. Prepend GotCar URL if relative
    return `${config.godcarWebUrl}${photoUrl.startsWith('/') ? '' : '/'}${photoUrl}`;
  } catch (err: any) {
    console.warn(`⚠️ [Publisher] Could not resolve photo (${photoUrl}):`, sanitizeLog(err.message));
    return photoUrl;
  }
}

/**
 * Publishes a single car listing to the configured Telegram channel using the album template
 */
export async function publishListingToChannel(
  bot: Bot,
  car: ListingItem,
  channelId: string = config.telegramChannelId
): Promise<{ success: boolean; messageId?: number; error?: string }> {
  const { caption, photoUrls } = formatVehiclePost(car);

  try {
    let messageId: number | undefined;

    // Filter valid photo URLs
    const validPhotos = photoUrls.filter(Boolean);

    if (validPhotos.length >= 2) {
      // Send as Telegram Media Album (up to 7 photos for the signature GotCar grid layout)
      const selectedPhotos = validPhotos.slice(0, 7);
      const mediaGroup = selectedPhotos.map((url, idx) => ({
        type: 'photo' as const,
        media: url,
        ...(idx === 0 ? { caption, parse_mode: 'HTML' as const } : {}),
      }));

      try {
        const sentMessages = await bot.api.sendMediaGroup(channelId, mediaGroup);
        messageId = sentMessages[0]?.message_id;
      } catch (albumErr: any) {
        console.warn(`⚠️ [Publisher] sendMediaGroup failed, falling back to single photo:`, sanitizeLog(albumErr.message));
        // Fallback: send single photo
        const single = await bot.api.sendPhoto(channelId, validPhotos[0], {
          caption,
          parse_mode: 'HTML',
        });
        messageId = single.message_id;
      }
    } else if (validPhotos.length === 1) {
      // Single photo post
      const sentMessage = await bot.api.sendPhoto(channelId, validPhotos[0], {
        caption,
        parse_mode: 'HTML',
      });
      messageId = sentMessage.message_id;
    } else {
      // Text only fallback
      const sentMessage = await bot.api.sendMessage(channelId, caption, {
        parse_mode: 'HTML',
      });
      messageId = sentMessage.message_id;
    }

    // Mark as published in tracking storage
    await GodCarApi.markPublished(car.id, messageId, car.title);

    console.log(`✅ [Publisher] Published "${car.title || car.id}" to Telegram channel ${channelId} (msg #${messageId})`);
    return { success: true, messageId };
  } catch (err: any) {
    const safeError = sanitizeLog(err.message || 'Unknown send error');
    console.error(`❌ [Publisher] Failed to publish car ${car.id}:`, safeError);
    return { success: false, error: safeError };
  }
}

/**
 * Processes pending published listings and publishes them to the Telegram channel.
 * Guarantees no duplicates by filtering against local storage & published flag.
 */
export async function processPendingListings(
  bot: Bot,
  batchLimit = 10
): Promise<{
  processed: number;
  succeeded: number;
  failed: number;
}> {
  if (!config.isTokenConfigured || !config.isChannelConfigured) {
    return { processed: 0, succeeded: 0, failed: 0 };
  }

  const pendingCars = await GodCarApi.getPendingListings(batchLimit);
  if (pendingCars.length === 0) {
    return { processed: 0, succeeded: 0, failed: 0 };
  }

  console.log(`📋 [Publisher] Found ${pendingCars.length} pending cars for Telegram channel.`);

  let succeeded = 0;
  let failed = 0;

  for (const car of pendingCars) {
    const result = await publishListingToChannel(bot, car);
    if (result.success) {
      succeeded++;
    } else {
      failed++;
    }

    // Pause 3 seconds between album posts to respect Telegram flood limits
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }

  return { processed: pendingCars.length, succeeded, failed };
}
