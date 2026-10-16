import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load .env relative to current directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

export interface AppConfig {
  telegramBotToken: string;
  telegramChannelId: string;
  godcarApiUrl: string;
  godcarWebUrl: string;
  pollIntervalMs: number;
  isTokenConfigured: boolean;
  isChannelConfigured: boolean;
  managerTelegram: string;
  managerPhone: string;
}

const rawToken = process.env.TELEGRAM_BOT_TOKEN || '';
const rawChannel = process.env.TELEGRAM_CHANNEL_ID || '';
const rawApiUrl = process.env.GODCAR_API_URL || 'https://gotcar.com.ua';
const rawWebUrl = process.env.GODCAR_WEB_URL || 'https://gotcar.com.ua';
const rawInterval = Number(process.env.POLL_INTERVAL_MS) || 30000;
const rawManagerTg = process.env.MANAGER_TELEGRAM || 'gotcarmanager';
const rawManagerPhone = process.env.MANAGER_PHONE || '+380 99 491 42 88';

export const config: AppConfig = {
  telegramBotToken: rawToken.trim(),
  telegramChannelId: rawChannel.trim(),
  godcarApiUrl: rawApiUrl.replace(/\/$/, ''),
  godcarWebUrl: rawWebUrl.replace(/\/$/, ''),
  pollIntervalMs: Math.max(5000, rawInterval),
  managerTelegram: rawManagerTg.replace('@', '').trim(),
  managerPhone: rawManagerPhone.trim(),
  isTokenConfigured:
    Boolean(rawToken.trim()) &&
    rawToken.trim() !== 'YOUR_NEW_BOT_TOKEN' &&
    rawToken.trim().length > 15,
  isChannelConfigured:
    Boolean(rawChannel.trim()) &&
    rawChannel.trim() !== 'YOUR_CHANNEL_ID',
};

/**
 * Strips any potential token signatures from error messages, URLs, or strings
 * to prevent leaking credentials in logs or responses.
 */
export function sanitizeLog(message: unknown): string {
  if (typeof message !== 'string') {
    try {
      message = JSON.stringify(message);
    } catch {
      message = String(message);
    }
  }
  let str = message as string;

  // Mask telegram bot token pattern (e.g. 123456789:ABCdefGHIjkl...)
  str = str.replace(/bot\d+:[A-Za-z0-9_-]+/g, 'bot[PROTECTED_TOKEN]');
  str = str.replace(/\b\d{8,11}:[A-Za-z0-9_-]{25,}\b/g, '[PROTECTED_TOKEN]');

  // Mask explicit configured token if known
  if (config.telegramBotToken && config.telegramBotToken.length > 5) {
    str = str.replaceAll(config.telegramBotToken, '[PROTECTED_TOKEN]');
  }

  return str;
}
