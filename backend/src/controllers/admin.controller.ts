import { Router, Response } from 'express';
import { AdminService } from '../services/admin.service.js';
import { AnalyticsService } from '../services/analytics.service.js';
import { AuthRequest, requireAdmin } from '../middleware/auth.middleware.js';
import { uploadSingle, uploadMultiple } from '../middleware/upload.middleware.js';

export const adminRouter = Router();

// Apply admin guard to all admin router endpoints
adminRouter.use(requireAdmin);

// Dashboard metrics and charts
adminRouter.get('/dashboard', async (req: AuthRequest, res: Response, next) => {
  try {
    const stats = await AdminService.getDashboardStats();
    res.json({ success: true, ...stats });
  } catch (error) {
    next(error);
  }
});

adminRouter.get('/analytics/daily', async (req: AuthRequest, res: Response, next) => {
  try {
    const { month } = req.query;
    const analytics = await AdminService.getDailyAnalytics(month ? String(month) : undefined);
    res.json({ success: true, analytics });
  } catch (error) {
    next(error);
  }
});

adminRouter.get('/analytics/overview', async (req: AuthRequest, res: Response, next) => {
  try {
    const period = (req.query.period as any) || '30d';
    const data = await AnalyticsService.getAnalyticsDashboard(period);
    res.json({ success: true, ...data });
  } catch (error) {
    next(error);
  }
});

// User management
adminRouter.get('/users', async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await AdminService.getUsers(req.query);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
});

adminRouter.patch('/users/:id/block', async (req: AuthRequest, res: Response, next) => {
  try {
    const user = await AdminService.toggleUserBlock(req.params.id, req.user!.id);
    res.json({ success: true, user });
  } catch (error) {
    next(error);
  }
});

// Listing reports
adminRouter.get('/reports', async (req: AuthRequest, res: Response, next) => {
  try {
    const reports = await AdminService.getReports();
    res.json({ success: true, reports });
  } catch (error) {
    next(error);
  }
});

adminRouter.patch('/reports/:id/status', async (req: AuthRequest, res: Response, next) => {
  try {
    const { status } = req.body;
    const report = await AdminService.updateReportStatus(req.params.id, status);
    res.json({ success: true, report });
  } catch (error) {
    next(error);
  }
});

// Create Brand & Model
adminRouter.post('/brands', async (req: AuthRequest, res: Response, next) => {
  try {
    const brand = await AdminService.createBrand(req.body, req.user!.id);
    res.status(201).json({ success: true, brand });
  } catch (error) {
    next(error);
  }
});

adminRouter.post('/models', async (req: AuthRequest, res: Response, next) => {
  try {
    const model = await AdminService.createModel(req.body, req.user!.id);
    res.status(201).json({ success: true, model });
  } catch (error) {
    next(error);
  }
});

// File upload endpoints (single & multiple)
adminRouter.post('/upload', (req: AuthRequest, res: Response, next) => {
  uploadSingle(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Файл не передано.' });
    }
    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({ success: true, url: fileUrl, filename: req.file.filename });
  });
});

adminRouter.post('/upload-multiple', (req: AuthRequest, res: Response, next) => {
  uploadMultiple(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    const files = (req.files as Express.Multer.File[]) || [];
    const urls = files.map((f) => `/uploads/${f.filename}`);
    res.json({ success: true, urls });
  });
});
