import { Router, Response } from 'express';
import { VinCheckService } from '../services/vin.service.js';
import { AuthRequest } from '../middleware/auth.middleware.js';

export const vinRouter = Router();

vinRouter.post('/check', async (req: AuthRequest, res: Response, next) => {
  try {
    const { vin } = req.body;
    const result = await VinCheckService.checkVin(vin, req.user?.id);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
});
