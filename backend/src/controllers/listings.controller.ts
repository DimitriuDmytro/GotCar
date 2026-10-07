import { Router, Response } from 'express';
import { ListingsService } from '../services/listings.service.js';
import { AuthRequest, requireAdmin } from '../middleware/auth.middleware.js';

export const listingsRouter = Router();

// Public: Browse catalog with filtering, sorting, pagination
listingsRouter.get('/', async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await ListingsService.getListings(req.query, req.user);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
});

// Middleware to require admin access OR authorized bot token
const requireAdminOrBotSecret = (req: AuthRequest, res: Response, next: any) => {
  if (req.user && req.user.role === 'ADMIN') {
    return next();
  }
  const secretHeader = (req.headers['x-bot-secret'] as string) || (req.headers['x-telegram-token'] as string);
  const validSecret = process.env.TELEGRAM_BOT_TOKEN || process.env.TELEGRAM_BOT_SECRET;
  if (validSecret && secretHeader && secretHeader === validSecret) {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: 'Доступ заборонено. Необхідні права адміністратора або дійсний авторизаційний ключ бота.',
  });
};

// Telegram Bot Integration: Get pending published listings for channel posting
listingsRouter.get('/telegram/pending', requireAdminOrBotSecret, async (req, res, next) => {
  try {
    const limit = Number(req.query.limit) || 10;
    const listings = await ListingsService.getPendingTelegramListings(limit);
    res.json({ success: true, listings, count: listings.length });
  } catch (error) {
    next(error);
  }
});

// Telegram Bot Integration: Get publication statistics
listingsRouter.get('/telegram/stats', requireAdminOrBotSecret, async (req, res, next) => {
  try {
    const stats = await ListingsService.getTelegramStats();
    res.json({ success: true, ...stats });
  } catch (error) {
    next(error);
  }
});

// Telegram Bot Integration: Reset all published cars for re-publishing to new channel
listingsRouter.post('/telegram/reset-all', requireAdminOrBotSecret, async (req, res, next) => {
  try {
    const result = await ListingsService.resetAllTelegramPublished();
    res.json({
      success: true,
      count: result.count,
      message: 'Всі опубліковані авто позначено для повторної публікації.',
    });
  } catch (error) {
    next(error);
  }
});

// Public: Get single listing details
listingsRouter.get('/:id', async (req: AuthRequest, res: Response, next) => {
  try {
    const recordView = req.query.recordView !== 'false';
    const visitorId = (req.headers['x-visitor-id'] as string)?.trim() || null;
    const ipAddress =
      (req.headers['cf-connecting-ip'] as string) ||
      (req.headers['x-real-ip'] as string) ||
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.socket.remoteAddress ||
      null;
    const userAgent = (req.headers['user-agent'] as string) || null;
    const listing = await ListingsService.getById(req.params.id, req.user, recordView, {
      ipAddress,
      userAgent,
      visitorId,
    });
    res.json({ success: true, listing });
  } catch (error) {
    next(error);
  }
});

// Analytics tracking: contact button click
listingsRouter.post('/:id/contact-click', async (req, res, next) => {
  try {
    await ListingsService.incrementContactClick(req.params.id);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

// Analytics tracking: share click
listingsRouter.post('/:id/share', async (req, res, next) => {
  try {
    await ListingsService.incrementShare(req.params.id);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

// STRICT ADMIN PROTECTED ROUTES (USER WILL GET 403 FORBIDDEN)
listingsRouter.post('/', requireAdmin, async (req: AuthRequest, res: Response, next) => {
  try {
    const listing = await ListingsService.createListing(req.body, req.user!.id);
    res.status(201).json({ success: true, listing });
  } catch (error) {
    next(error);
  }
});

listingsRouter.patch('/:id', requireAdmin, async (req: AuthRequest, res: Response, next) => {
  try {
    const listing = await ListingsService.updateListing(req.params.id, req.body, req.user!.id);
    res.json({ success: true, listing });
  } catch (error) {
    next(error);
  }
});

listingsRouter.put('/:id', requireAdmin, async (req: AuthRequest, res: Response, next) => {
  try {
    const listing = await ListingsService.updateListing(req.params.id, req.body, req.user!.id);
    res.json({ success: true, listing });
  } catch (error) {
    next(error);
  }
});

listingsRouter.delete('/:id', requireAdmin, async (req: AuthRequest, res: Response, next) => {
  try {
    await ListingsService.deleteListing(req.params.id, req.user!.id);
    res.json({ success: true, message: 'Оголошення успішно видалено.' });
  } catch (error) {
    next(error);
  }
});

listingsRouter.post('/:id/publish', requireAdmin, async (req: AuthRequest, res: Response, next) => {
  try {
    const listing = await ListingsService.setStatus(req.params.id, 'PUBLISHED', req.user!.id);
    res.json({ success: true, listing });
  } catch (error) {
    next(error);
  }
});

listingsRouter.post('/:id/hide', requireAdmin, async (req: AuthRequest, res: Response, next) => {
  try {
    const listing = await ListingsService.setStatus(req.params.id, 'HIDDEN', req.user!.id);
    res.json({ success: true, listing });
  } catch (error) {
    next(error);
  }
});

// Telegram Bot Integration: Mark listing as published to Telegram channel
listingsRouter.post('/:id/telegram-published', requireAdminOrBotSecret, async (req: AuthRequest, res: Response, next) => {
  try {
    const { messageId } = req.body;
    const listing = await ListingsService.markTelegramPublished(req.params.id, messageId);
    res.json({ success: true, listing });
  } catch (error) {
    next(error);
  }
});

// Telegram Bot Integration: Reset Telegram status (for re-publishing if needed)
listingsRouter.post('/:id/telegram-reset', requireAdminOrBotSecret, async (req: AuthRequest, res: Response, next) => {
  try {
    const listing = await ListingsService.resetTelegramPublished(req.params.id);
    res.json({ success: true, listing });
  } catch (error) {
    next(error);
  }
});

