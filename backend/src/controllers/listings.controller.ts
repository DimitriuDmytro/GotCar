import { Router, Response } from 'express';
import { ListingsService } from '../services/listings.service.js';
import { AuthRequest, requireAdmin } from '../middleware/auth.middleware.js';

export const listingsRouter = Router();

// Public: Browse catalog with filtering, sorting, pagination
listingsRouter.get('/', async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await ListingsService.getListings(req.query, req.user?.id);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
});

// Public: Get single listing details
listingsRouter.get('/:id', async (req: AuthRequest, res: Response, next) => {
  try {
    const recordView = req.query.recordView !== 'false';
    const listing = await ListingsService.getById(req.params.id, req.user?.id, recordView);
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
