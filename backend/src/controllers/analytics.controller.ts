import { Router, Request, Response } from 'express';
import { AnalyticsService } from '../services/analytics.service.js';
import { AuthRequest } from '../middleware/auth.middleware.js';

export const analyticsRouter = Router();

// Helper to extract client IP safely
function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

// Public: Track Page View
analyticsRouter.post('/pageview', async (req: AuthRequest, res: Response, next) => {
  try {
    const { path, title, referrer, device, browser, os, visitorId: bodyVisitorId } = req.body;

    const visitorId =
      bodyVisitorId ||
      (req.headers['x-visitor-id'] as string) ||
      'anon_' + Math.random().toString(36).substring(2, 10);

    const ipAddress = getClientIp(req);
    const userAgent = req.headers['user-agent'] || undefined;
    const userId = req.user?.id || undefined;

    await AnalyticsService.trackPageView({
      visitorId,
      userId,
      path: path || '/',
      title: title || undefined,
      referrer: referrer || undefined,
      device: device || undefined,
      browser: browser || undefined,
      os: os || undefined,
      ipAddress,
      userAgent,
    });

    res.json({ success: true });
  } catch (error) {
    // Analytics tracking should not break client experience
    console.error('⚠️ [Analytics track pageview error]:', error);
    res.status(200).json({ success: false });
  }
});

// Public: Track Custom Event / Action
analyticsRouter.post('/event', async (req: AuthRequest, res: Response, next) => {
  try {
    const { category, action, label, metadata, path, visitorId: bodyVisitorId } = req.body;

    const visitorId =
      bodyVisitorId ||
      (req.headers['x-visitor-id'] as string) ||
      'anon_' + Math.random().toString(36).substring(2, 10);

    const ipAddress = getClientIp(req);
    const userId = req.user?.id || undefined;

    await AnalyticsService.trackEvent({
      visitorId,
      userId,
      category: category || 'ENGAGEMENT',
      action: action || 'ACTION',
      label: label || undefined,
      metadata,
      path: path || undefined,
      ipAddress,
    });

    res.json({ success: true });
  } catch (error) {
    console.error('⚠️ [Analytics track event error]:', error);
    res.status(200).json({ success: false });
  }
});
