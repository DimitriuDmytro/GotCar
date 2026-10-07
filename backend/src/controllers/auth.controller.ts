import { Router, Response } from 'express';
import { AuthService } from '../services/auth.service.js';
import { AuthRequest, requireAuth } from '../middleware/auth.middleware.js';
import { authLimiter, mfaLimiter } from '../middleware/rateLimit.middleware.js';

export const authRouter = Router();

authRouter.post('/register', authLimiter, async (req, res, next) => {
  try {
    const { email, password, phone, firstName, lastName, city } = req.body;
    const result = await AuthService.register({ email, password, phone, firstName, lastName, city });
    res.status(201).json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/login', authLimiter, async (req, res, next) => {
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

// Verify MFA login with 6-digit TOTP code
authRouter.post('/mfa/verify', mfaLimiter, async (req, res, next) => {
  try {
    const { tempToken, code } = req.body;
    if (!tempToken || !code) {
      return res.status(400).json({ success: false, message: 'Вкажіть токен та 6-значний код підтвердження.' });
    }
    const result = await AuthService.verifyMfaLogin(tempToken, code);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
});

// Setup MFA: Generate secret & QR code URI
authRouter.post('/mfa/setup', requireAuth, async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await AuthService.setupMfa(req.user!.id);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
});

// Enable MFA after user enters code from their authenticator app
authRouter.post('/mfa/enable', requireAuth, async (req: AuthRequest, res: Response, next) => {
  try {
    const { code } = req.body;
    if (!code) {
      return res.status(400).json({ success: false, message: 'Вкажіть 6-значний код перевірки.' });
    }
    const result = await AuthService.confirmEnableMfa(req.user!.id, code);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

// Disable MFA
authRouter.post('/mfa/disable', requireAuth, async (req: AuthRequest, res: Response, next) => {
  try {
    const { code } = req.body;
    if (!code) {
      return res.status(400).json({ success: false, message: 'Вкажіть 6-значний код підтвердження.' });
    }
    const result = await AuthService.disableMfa(req.user!.id, code);
    res.json(result);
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

