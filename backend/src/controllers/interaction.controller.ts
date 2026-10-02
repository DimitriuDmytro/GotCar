import { Router, Response } from 'express';
import {
  FavoritesService,
  LikesService,
  ComparisonService,
  SavedSearchesService,
} from '../services/interaction.service.js';
import { NotificationService } from '../services/notifications.service.js';
import { AuthRequest, requireAuth } from '../middleware/auth.middleware.js';

export const interactionRouter = Router();

// Favorites
interactionRouter.post('/favorites/toggle/:listingId', requireAuth, async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await FavoritesService.toggle(req.user!.id, req.params.listingId);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
});

interactionRouter.get('/favorites', requireAuth, async (req: AuthRequest, res: Response, next) => {
  try {
    const items = await FavoritesService.getUserFavorites(req.user!.id);
    res.json({ success: true, items });
  } catch (error) {
    next(error);
  }
});

// Likes
interactionRouter.post('/likes/toggle/:listingId', requireAuth, async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await LikesService.toggle(req.user!.id, req.params.listingId);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
});

interactionRouter.get('/likes', requireAuth, async (req: AuthRequest, res: Response, next) => {
  try {
    const items = await LikesService.getUserLiked(req.user!.id);
    res.json({ success: true, items });
  } catch (error) {
    next(error);
  }
});

// Comparison (Max 3 items)
interactionRouter.post('/comparisons/toggle/:listingId', requireAuth, async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await ComparisonService.toggle(req.user!.id, req.params.listingId);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
});

interactionRouter.get('/comparisons', requireAuth, async (req: AuthRequest, res: Response, next) => {
  try {
    const items = await ComparisonService.getUserComparisons(req.user!.id);
    res.json({ success: true, items });
  } catch (error) {
    next(error);
  }
});

interactionRouter.delete('/comparisons', requireAuth, async (req: AuthRequest, res: Response, next) => {
  try {
    await ComparisonService.clear(req.user!.id);
    res.json({ success: true, message: 'Порівняння очищено.' });
  } catch (error) {
    next(error);
  }
});

// Saved Searches
interactionRouter.post('/saved-searches', requireAuth, async (req: AuthRequest, res: Response, next) => {
  try {
    const { name, criteria } = req.body;
    const item = await SavedSearchesService.create(req.user!.id, name, criteria);
    res.status(201).json({ success: true, item });
  } catch (error) {
    next(error);
  }
});

interactionRouter.get('/saved-searches', requireAuth, async (req: AuthRequest, res: Response, next) => {
  try {
    const items = await SavedSearchesService.list(req.user!.id);
    res.json({ success: true, items });
  } catch (error) {
    next(error);
  }
});

interactionRouter.delete('/saved-searches/:id', requireAuth, async (req: AuthRequest, res: Response, next) => {
  try {
    await SavedSearchesService.delete(req.params.id, req.user!.id);
    res.json({ success: true, message: 'Збережений пошук видалено.' });
  } catch (error) {
    next(error);
  }
});

// Notifications
interactionRouter.get('/notifications', requireAuth, async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await NotificationService.getUserNotifications(req.user!.id);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
});

interactionRouter.patch('/notifications/:id/read', requireAuth, async (req: AuthRequest, res: Response, next) => {
  try {
    await NotificationService.markAsRead(req.params.id, req.user!.id);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

interactionRouter.patch('/notifications/read-all', requireAuth, async (req: AuthRequest, res: Response, next) => {
  try {
    await NotificationService.markAllAsRead(req.user!.id);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});
