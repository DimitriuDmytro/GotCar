import { Router, Response } from 'express';
import { SubmissionsService } from '../services/submissions.service.js';
import { AuthRequest, requireAdmin } from '../middleware/auth.middleware.js';
import { submissionLimiter } from '../middleware/rateLimit.middleware.js';

export const submissionsRouter = Router();

// Public: Client submits a request to sell vehicle via GodCar
submissionsRouter.post('/', submissionLimiter, async (req: AuthRequest, res: Response, next) => {
  try {
    const submission = await SubmissionsService.createSubmission(req.body, req.user?.id);
    res.status(201).json({
      success: true,
      message: 'Дякуємо! Заявку отримано. Менеджер GodCar звʼяжеться з вами найближчим часом.',
      submission,
    });
  } catch (error) {
    next(error);
  }
});

// Admin: View all client submissions
submissionsRouter.get('/', requireAdmin, async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await SubmissionsService.getSubmissions(req.query);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
});

// Admin: Get single submission
submissionsRouter.get('/:id', requireAdmin, async (req: AuthRequest, res: Response, next) => {
  try {
    const submission = await SubmissionsService.getById(req.params.id);
    res.json({ success: true, submission });
  } catch (error) {
    next(error);
  }
});

// Admin: Update submission status
submissionsRouter.patch('/:id/status', requireAdmin, async (req: AuthRequest, res: Response, next) => {
  try {
    const { status, adminNotes } = req.body;
    const submission = await SubmissionsService.updateStatus(req.params.id, status, adminNotes);
    res.json({ success: true, submission });
  } catch (error) {
    next(error);
  }
});

// Admin: Convert submission to listing draft
submissionsRouter.post('/:id/convert-to-listing', requireAdmin, async (req: AuthRequest, res: Response, next) => {
  try {
    const draftData = await SubmissionsService.convertToDraftListing(req.params.id, req.user!.id);
    res.json({ success: true, draft: draftData });
  } catch (error) {
    next(error);
  }
});

// Admin: Publish submission directly to live catalog
submissionsRouter.post('/:id/publish-direct', requireAdmin, async (req: AuthRequest, res: Response, next) => {
  try {
    const listing = await SubmissionsService.publishSubmissionDirect(req.params.id, req.user!.id);
    res.json({
      success: true,
      message: 'Автомобіль успішно опубліковано в каталозі GodCar!',
      listing,
    });
  } catch (error) {
    next(error);
  }
});

// Admin: Permanently delete submission
submissionsRouter.delete('/:id', requireAdmin, async (req: AuthRequest, res: Response, next) => {
  try {
    const deleteLinked = req.query.deleteListing !== 'false';
    await SubmissionsService.deleteSubmission(req.params.id, req.user!.id, deleteLinked);
    res.json({ success: true, message: 'Заявку успішно видалено.' });
  } catch (error) {
    next(error);
  }
});

