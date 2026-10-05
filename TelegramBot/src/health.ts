import { Bot } from 'grammy';
import { config, sanitizeLog } from './config.js';
import { GodCarApi } from './api.js';

export interface HealthCheckResult {
  telegram: 'CONNECTED' | 'DISCONNECTED';
  telegramDetail?: string;
  godcarApi: 'CONNECTED' | 'DISCONNECTED';
  godcarDetail?: string;
  channel: 'CONNECTED' | 'DISCONNECTED';
  channelDetail?: string;
  botUsername?: string;
}

/**
 * Executes full 4-step security and connectivity verification
 */
export async function performHealthCheck(existingBot?: Bot): Promise<HealthCheckResult> {
  const result: HealthCheckResult = {
    telegram: 'DISCONNECTED',
    godcarApi: 'DISCONNECTED',
    channel: 'DISCONNECTED',
  };

  // 1. Check GodCar Backend API
  try {
    const apiHealth = await GodCarApi.checkHealth();
    if (apiHealth.ok) {
      result.godcarApi = 'CONNECTED';
      result.godcarDetail = apiHealth.message;
    } else {
      result.godcarApi = 'DISCONNECTED';
      result.godcarDetail = apiHealth.message;
    }
  } catch (err: any) {
    result.godcarApi = 'DISCONNECTED';
    result.godcarDetail = sanitizeLog(err.message || 'Offline');
  }

  // 2. Check TELEGRAM_BOT_TOKEN & Telegram Bot API
  if (!config.isTokenConfigured) {
    result.telegram = 'DISCONNECTED';
    result.telegramDetail = 'Token not configured or using placeholder';
    result.channel = 'DISCONNECTED';
    result.channelDetail = 'Cannot check channel without bot token';
    return result;
  }

  let bot = existingBot;
  if (!bot) {
    try {
      bot = new Bot(config.telegramBotToken);
    } catch (err: any) {
      result.telegram = 'DISCONNECTED';
      result.telegramDetail = sanitizeLog(err.message || 'Invalid bot initialization');
      return result;
    }
  }

  let botId: number | undefined;
  try {
    const me = await bot.api.getMe();
    result.telegram = 'CONNECTED';
    result.botUsername = me.username;
    result.telegramDetail = `@${me.username}`;
    botId = me.id;
  } catch (err: any) {
    result.telegram = 'DISCONNECTED';
    result.telegramDetail = sanitizeLog(err.message || 'Failed to authenticate with Telegram API');
    result.channel = 'DISCONNECTED';
    result.channelDetail = 'Telegram API authentication failed';
    return result;
  }

  // 3. Check Channel Access & Permissions
  if (!config.isChannelConfigured) {
    result.channel = 'DISCONNECTED';
    result.channelDetail = 'Channel ID not configured or placeholder';
    return result;
  }

  try {
    // 3a. Verify bot can access the channel
    const chat = await bot.api.getChat(config.telegramChannelId);

    // 3b. Verify bot is an administrator with permission to post
    if (botId) {
      const member = await bot.api.getChatMember(config.telegramChannelId, botId);

      if (member.status === 'creator') {
        result.channel = 'CONNECTED';
        result.channelDetail = `${chat.type} (Creator)`;
      } else if (member.status === 'administrator') {
        // Check post permissions
        const canPost = (member as any).can_post_messages !== false;
        if (canPost) {
          result.channel = 'CONNECTED';
          result.channelDetail = `${chat.type} (Admin: can post messages)`;
        } else {
          result.channel = 'DISCONNECTED';
          result.channelDetail = 'Admin rights exist, but "can_post_messages" is disabled';
        }
      } else {
        result.channel = 'DISCONNECTED';
        result.channelDetail = `Bot is ${member.status}, must be Channel Administrator`;
      }
    } else {
      result.channel = 'CONNECTED';
    }
  } catch (err: any) {
    result.channel = 'DISCONNECTED';
    result.channelDetail = sanitizeLog(err.message || 'Channel unreachable');
  }

  return result;
}

/**
 * Formats the health check result strictly according to the user specification
 */
export function formatHealthMessage(health: HealthCheckResult): string {
  return [
    `Telegram: ${health.telegram}`,
    `GodCar API: ${health.godcarApi}`,
    `Channel: ${health.channel}`,
  ].join('\n');
}

// Standalone CLI execution: npm run health
if (process.argv[1]?.endsWith('health.ts') || process.argv[1]?.endsWith('health.js')) {
  console.log('\n=================================================');
  console.log('🔍 Running GodCar System Health Check...');
  console.log('=================================================');

  performHealthCheck().then((res) => {
    console.log(formatHealthMessage(res));
    console.log('=================================================\n');
    if (res.telegramDetail && res.telegram !== 'CONNECTED') {
      console.log(`ℹ️ Telegram status detail: ${res.telegramDetail}`);
    }
    if (res.godcarDetail && res.godcarApi !== 'CONNECTED') {
      console.log(`ℹ️ GodCar API status detail: ${res.godcarDetail}`);
    }
    if (res.channelDetail && res.channel !== 'CONNECTED') {
      console.log(`ℹ️ Channel status detail: ${res.channelDetail}`);
    }
  });
}
