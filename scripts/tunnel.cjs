const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
// Load environment variables from TelegramBot/.env if available
const envPath = path.resolve(__dirname, '..', 'TelegramBot', '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split(/\r?\n/).forEach((l) => {
    const parts = l.split('=');
    if (parts.length >= 2 && !l.startsWith('#')) {
      const key = parts[0].trim();
      const val = parts.slice(1).join('=').trim();
      process.env[key] = val;
    }
  });
}

let activeTunnelUrl = null;
let currentProcess = null;

function updateEnvFile(newUrl) {
  try {
    if (!fs.existsSync(envPath)) return;
    let content = fs.readFileSync(envPath, 'utf8');
    if (content.includes('GODCAR_WEB_URL=')) {
      content = content.replace(/GODCAR_WEB_URL=.*/, `GODCAR_WEB_URL=${newUrl}`);
    } else {
      content += `\nGODCAR_WEB_URL=${newUrl}\n`;
    }
    fs.writeFileSync(envPath, content, 'utf8');
  } catch (err) {
    console.error('⚠️ [Tunnel] Could not update TelegramBot/.env:', err.message);
  }
}

async function updateTelegramButtons(newUrl) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const channel = process.env.TELEGRAM_CHANNEL_ID || '@godcar_official';
  if (!token || token === 'YOUR_NEW_BOT_TOKEN') return;

  try {
    const res = await fetch('http://localhost:4000/api/listings?status=PUBLISHED&limit=50');
    if (!res.ok) return;
    const data = await res.json();
    const cars = (data.items || []).filter((c) => c.telegramMessageId);

    for (const car of cars) {
      const carUrl = `${newUrl.replace(/\/$/, '')}/cars/${encodeURIComponent(car.slug || car.id)}`;
      const payload = {
        chat_id: channel,
        message_id: car.telegramMessageId,
        reply_markup: {
          inline_keyboard: [[{ text: '🔎 Переглянути авто', url: carUrl }]],
        },
      };

      await fetch(`https://api.telegram.org/bot${token}/editMessageReplyMarkup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(() => {});
    }
    console.log(`✅ [Tunnel] Оновлено кнопки в Telegram-каналі на: ${newUrl}`);
  } catch (err) {
    // Non-critical, ignore
  }
}

function startTunnel() {
  console.log('🔄 [Tunnel] Підключення публічного тунелю для телефону та інших пристроїв...');

  const sshArgs = [
    '-o', 'StrictHostKeyChecking=no',
    '-o', 'ServerAliveInterval=15',
    '-o', 'ServerAliveCountMax=4',
    '-o', 'ExitOnForwardFailure=yes',
    '-R', '80:localhost:3000',
    'serveo.net',
  ];

  currentProcess = spawn('ssh', sshArgs, { stdio: ['ignore', 'pipe', 'pipe'] });

  let urlFound = false;

  const handleOutput = (data) => {
    const text = data.toString();
    const match = text.match(/https:\/\/[a-zA-Z0-9.-]+\.serveousercontent\.com/i);
    if (match && !urlFound) {
      urlFound = true;
      activeTunnelUrl = match[0];

      console.log('\n========================================================================');
      console.log('🌍 ПУБЛІЧНИЙ ДОСТУП ГОТОВИЙ (HTTPS):');
      console.log(`👉 Посилання для телефону / ноутбука: \x1b[32m\x1b[1m${activeTunnelUrl}\x1b[0m`);
      console.log('========================================================================\n');

      updateEnvFile(activeTunnelUrl);
      setTimeout(() => {
        updateTelegramButtons(activeTunnelUrl);
      }, 4000);
    }
  };

  currentProcess.stdout.on('data', handleOutput);
  currentProcess.stderr.on('data', handleOutput);

  currentProcess.on('close', (code) => {
    console.log(`⚠️ [Tunnel] З'єднання перезапускається (код: ${code}). Очікування 5 сек...`);
    urlFound = false;
    setTimeout(startTunnel, 5000);
  });

  currentProcess.on('error', (err) => {
    console.error('❌ [Tunnel Error]:', err.message);
  });
}

// Clean exit handlers
process.on('SIGINT', () => {
  if (currentProcess) currentProcess.kill();
  process.exit(0);
});
process.on('SIGTERM', () => {
  if (currentProcess) currentProcess.kill();
  process.exit(0);
});

startTunnel();
