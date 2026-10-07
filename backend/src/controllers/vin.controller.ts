import { Router, Response } from 'express';
import { VinCheckService } from '../services/vin.service.js';
import { AuthRequest } from '../middleware/auth.middleware.js';
import { vinLimiter } from '../middleware/rateLimit.middleware.js';

export const vinRouter = Router();

vinRouter.post('/check', vinLimiter, async (req: AuthRequest, res: Response, next) => {
  try {
    const { vin, brand, model, year } = req.body;
    const result = await VinCheckService.checkVin(vin, req.user?.id, { brand, model, year: year ? Number(year) : undefined });
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
});
