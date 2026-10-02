import { Router, Response } from 'express';
import { SettingsService, AdminService } from '../services/admin.service.js';
import { AuthRequest, requireAdmin } from '../middleware/auth.middleware.js';

export const settingsRouter = Router();

// Public: Get dynamic contact settings
settingsRouter.get('/contact', async (req, res, next) => {
  try {
    const settings = await SettingsService.getContactSettings();
    res.json({ success: true, settings });
  } catch (error) {
    next(error);
  }
});

// Admin: Update contact settings
settingsRouter.put('/contact', requireAdmin, async (req: AuthRequest, res: Response, next) => {
  try {
    const updated = await SettingsService.updateContactSettings(req.body, req.user!.id);
    res.json({ success: true, settings: updated });
  } catch (error) {
    next(error);
  }
});

// Public: Get site settings (currency rates, hero texts)
settingsRouter.get('/site', async (req, res, next) => {
  try {
    const settings = await SettingsService.getSiteSettings();
    res.json({ success: true, settings });
  } catch (error) {
    next(error);
  }
});

// Admin: Update site settings
settingsRouter.put('/site', requireAdmin, async (req: AuthRequest, res: Response, next) => {
  try {
    const updated = await SettingsService.updateSiteSettings(req.body, req.user!.id);
    res.json({ success: true, settings: updated });
  } catch (error) {
    next(error);
  }
});

// Public: Get brands and models list
settingsRouter.get('/brands', async (req, res, next) => {
  try {
    const brands = await AdminService.getBrands();
    res.json({ success: true, brands });
  } catch (error) {
    next(error);
  }
});

// Admin: Get Telegram Bot settings status
settingsRouter.get('/telegram', requireAdmin, async (req: AuthRequest, res: Response, next) => {
  try {
    const token = process.env.TELEGRAM_BOT_TOKEN || '';
    const chatId = process.env.TELEGRAM_CHAT_ID || '';
    const maskedToken = token ? `${token.substring(0, 6)}...${token.slice(-4)}` : '';
    res.json({
      success: true,
      configured: Boolean(token && chatId),
      token: token,
      tokenMasked: maskedToken,
      chatId: chatId,
    });
  } catch (error) {
    next(error);
  }
});

// Admin: Update Telegram Bot settings
settingsRouter.put('/telegram', requireAdmin, async (req: AuthRequest, res: Response, next) => {
  try {
    const { token, chatId } = req.body;
    process.env.TELEGRAM_BOT_TOKEN = token || '';
    process.env.TELEGRAM_CHAT_ID = chatId || '';

    // Persist to .env file if it exists
    const fs = await import('fs');
    const path = await import('path');
    const envPath = path.resolve(process.cwd(), '.env');
    if (fs.existsSync(envPath)) {
      let content = fs.readFileSync(envPath, 'utf8');
      if (content.includes('TELEGRAM_BOT_TOKEN=')) {
        content = content.replace(/TELEGRAM_BOT_TOKEN=.*/g, `TELEGRAM_BOT_TOKEN="${token || ''}"`);
      } else {
        content += `\nTELEGRAM_BOT_TOKEN="${token || ''}"`;
      }
      if (content.includes('TELEGRAM_CHAT_ID=')) {
        content = content.replace(/TELEGRAM_CHAT_ID=.*/g, `TELEGRAM_CHAT_ID="${chatId || ''}"`);
      } else {
        content += `\nTELEGRAM_CHAT_ID="${chatId || ''}"`;
      }
      fs.writeFileSync(envPath, content, 'utf8');
    }

    res.json({
      success: true,
      message: 'Налаштування Telegram збережено успішно!',
      configured: Boolean(token && chatId),
    });
  } catch (error) {
    next(error);
  }
});

// Admin: Send test Telegram notification
settingsRouter.post('/telegram/test', requireAdmin, async (req: AuthRequest, res: Response, next) => {
  try {
    const { token, chatId } = req.body;
    const activeToken = token || process.env.TELEGRAM_BOT_TOKEN;
    const activeChatId = chatId || process.env.TELEGRAM_CHAT_ID;

    if (!activeToken || !activeChatId) {
      return res.status(400).json({
        success: false,
        message: 'Вкажіть Telegram Bot Token та Chat ID для відправки тесту.',
      });
    }

    const { TelegramService } = await import('../services/telegram.service.js');
    await TelegramService.sendTestNotification(activeToken, activeChatId);

    res.json({
      success: true,
      message: '✅ Тестове повідомлення успішно надіслано у ваш Telegram чат!',
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || 'Не вдалося надіслати тестове повідомлення в Telegram.',
    });
  }
});

