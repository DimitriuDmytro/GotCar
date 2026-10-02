import { Router, Response } from 'express';
import { AuthService } from '../services/auth.service.js';
import { AuthRequest, requireAuth } from '../middleware/auth.middleware.js';

export const authRouter = Router();

authRouter.post('/register', async (req, res, next) => {
  try {
    const { email, password, phone, firstName, lastName } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Вкажіть email та пароль.' });
    }
    const result = await AuthService.register({ email, password, phone, firstName, lastName });
    res.status(201).json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Вкажіть email та пароль.' });
    }
    const result = await AuthService.login(email, password);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
});

authRouter.get('/me', requireAuth, async (req: AuthRequest, res: Response, next) => {
  try {
    const user = await AuthService.getMe(req.user!.id);
    res.json({ success: true, user });
  } catch (error) {
    next(error);
  }
});

authRouter.put('/profile', requireAuth, async (req: AuthRequest, res: Response, next) => {
  try {
    const updated = await AuthService.updateProfile(req.user!.id, req.body);
    res.json({ success: true, profile: updated });
  } catch (error) {
    next(error);
  }
});
