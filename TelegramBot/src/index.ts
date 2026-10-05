import { config, sanitizeLog } from './config.js';
import { performHealthCheck, formatHealthMessage } from './health.js';
import { createBot } from './bot.js';
import { processPendingListings } from './publisher.js';
import { Bot } from 'grammy';

async function main() {
  console.log('\n=================================================');
  console.log('🤖 Starting GodCar Telegram Bot Service...');
  console.log('=================================================');

  // Perform 4-step startup security & connectivity verification
  const initialHealth = await performHealthCheck();

  console.log('[1/4] Checking TELEGRAM_BOT_TOKEN...');
  if (config.isTokenConfigured) {
    console.log('      ✓ Token loaded successfully (Protected)');
  } else {
    console.log('      ⚠️ TELEGRAM_BOT_TOKEN is not configured or using placeholder in .env');
  }

  console.log('[2/4] Testing Telegram Bot API connection...');
  console.log(`      Status: ${initialHealth.telegram} ${initialHealth.telegramDetail || ''}`);

  console.log('[3/4] Testing GodCar Backend API connection...');
  console.log(`      Status: ${initialHealth.godcarApi} (${config.godcarApiUrl})`);

  console.log('[4/4] Verifying Telegram Channel access & posting permissions...');
  console.log(`      Status: ${initialHealth.channel} ${initialHealth.channelDetail || ''}`);

  console.log('-------------------------------------------------');
  console.log('Health check summary (/health format):');
  console.log(formatHealthMessage(initialHealth));
  console.log('=================================================\n');

  if (!config.isTokenConfigured) {
    console.log('ℹ️ Bot is waiting for actual TELEGRAM_BOT_TOKEN.');
    console.log('👉 Please edit TelegramBot/.env and replace YOUR_NEW_BOT_TOKEN with your actual token from @BotFather.');
    console.log('👉 Also set TELEGRAM_CHANNEL_ID (e.g., @godcar_channel or -1001234567890).');
    console.log('ℹ️ Once configured, start the service with: npm run start\n');
    return;
  }

  try {
    const bot = createBot();

    // Start background auto-publisher loop
    let isProcessing = false;
    const runPublisherCycle = async () => {
      if (isProcessing) return;
      isProcessing = true;
      try {
        await processPendingListings(bot);
      } catch (err: any) {
        console.error('❌ [AutoPublisher Loop Error]:', sanitizeLog(err.message));
      } finally {
        isProcessing = false;
      }
    };

    // Run first check right after startup
    setTimeout(() => {
      runPublisherCycle();
    }, 3000);

    // Schedule periodic polling
    const intervalTimer = setInterval(runPublisherCycle, config.pollIntervalMs);
    console.log(`🔄 Auto-publisher active: checking every ${Math.round(config.pollIntervalMs / 1000)} seconds.`);

    // Start Telegram bot long polling
    console.log('🚀 Telegram Bot is listening for incoming commands (/start, /health, /status, /publish)...');
    await bot.start({
      onStart: (info) => {
        console.log(`🎉 Bot @${info.username} successfully connected and online!`);
      },
    });

    // Handle process termination
    process.once('SIGINT', () => {
      clearInterval(intervalTimer);
      bot.stop();
      process.exit(0);
    });
    process.once('SIGTERM', () => {
      clearInterval(intervalTimer);
      bot.stop();
      process.exit(0);
    });
  } catch (err: any) {
    console.error('❌ [Startup Error]:', sanitizeLog(err.message));
  }
}

main().catch((err) => {
  console.error('❌ [Fatal Startup Error]:', sanitizeLog(err.message));
});
