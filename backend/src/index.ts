import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { Server } from 'socket.io';
import dotenv from 'dotenv';

dotenv.config();

import { authenticateToken } from './middleware/auth.middleware.js';
import { errorHandler } from './middleware/error.middleware.js';
import { globalApiLimiter } from './middleware/rateLimit.middleware.js';
import { authRouter } from './controllers/auth.controller.js';
import { listingsRouter } from './controllers/listings.controller.js';
import { submissionsRouter } from './controllers/submissions.controller.js';
import { interactionRouter } from './controllers/interaction.controller.js';
import { chatRouter } from './controllers/chat.controller.js';
import { vinRouter } from './controllers/vin.controller.js';
import { settingsRouter } from './controllers/settings.controller.js';
import { adminRouter } from './controllers/admin.controller.js';
import { uploadRouter } from './controllers/upload.controller.js';
import { analyticsRouter } from './controllers/analytics.controller.js';
import { setupChatSocket } from './socket/chat.socket.js';

const app = express();
const server = http.createServer(app);

// Enable trust proxy for reverse proxy setups (Nginx, Cloudflare)
app.set('trust proxy', 1);

const FRONTEND_PORT = process.env.FRONTEND_PORT || 3000;
const allowedOrigins = [
  `http://localhost:${FRONTEND_PORT}`,
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://godcar.ua:3000',
  'http://godcar.ua',
  'https://godcar.ua',
  'https://gotcar.ua',
  'https://www.gotcar.ua',
  'https://gotcar.com.ua',
  'https://www.gotcar.com.ua',
  'https://website-delta-two-sas2ihx2y4.vercel.app',
  'https://website-got-car.vercel.app',
];

const isAllowedOrigin = (origin?: string): boolean => {
  if (!origin) return true;
  if (allowedOrigins.includes(origin)) return true;
  if (process.env.NEXT_PUBLIC_SITE_URL && origin === process.env.NEXT_PUBLIC_SITE_URL) return true;
  if (process.env.FRONTEND_URL && origin === process.env.FRONTEND_URL) return true;
  if (origin.endsWith('.vercel.app')) return true;
  return false;
};

// Socket.IO configuration
const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin)) {
        callback(null, true);
      } else {
        callback(new Error('CORS policy: Not allowed by GotCar security rules'));
      }
    },
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

setupChatSocket(io);

// Comprehensive Security Headers via Helmet
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
        fontSrc: ["'self'", 'data:'],
        connectSrc: ["'self'", 'ws:', 'wss:', 'http:', 'https:'],
        frameAncestors: ["'none'"],
        objectSrc: ["'none'"],
      },
    },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
    xContentTypeOptions: true,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    xFrameOptions: { action: 'deny' },
  })
);

// Secure CORS configuration
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, or server-to-server)
      if (isAllowedOrigin(origin)) {
        callback(null, true);
      } else {
        callback(new Error('CORS policy: Not allowed by GotCar security rules'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Visitor-Id', 'X-Bot-Secret', 'X-Telegram-Token'],
  })
);

// Body parsing with safe limits
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static uploads serving with security headers
const projectRoot = process.cwd().endsWith('backend') ? path.resolve(process.cwd(), '..') : process.cwd();
const uploadsDir = path.resolve(projectRoot, 'uploads');
app.use(
  '/uploads',
  express.static(uploadsDir, {
    dotfiles: 'ignore',
    index: false,
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'none'");
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
    },
  })
);

// Global rate limiting for general API calls
app.use('/api', globalApiLimiter);

// Attach JWT authentication state
app.use(authenticateToken);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'GotCar Automotive Platform Backend',
    timestamp: new Date().toISOString(),
  });
});

// REST API Routers
app.use('/api/auth', authRouter);
app.use('/api/listings', listingsRouter);
app.use('/api/submissions', submissionsRouter);
app.use('/api/interactions', interactionRouter);
app.use('/api/chat', chatRouter);
app.use('/api/vin', vinRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/admin', adminRouter);
app.use('/api/upload', uploadRouter);
app.use('/api/analytics', analyticsRouter);

// Centralized error handler
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 4000;
if (!process.env.VERCEL) {
  server.listen(PORT, () => {
    console.log(`===============================================`);
    console.log(`🚗 GotCar Backend API listening on port ${PORT}`);
    console.log(`📡 Socket.IO server running`);
    console.log(`📁 Uploads served safely from ${uploadsDir}`);
    console.log(`🛡️ Rate limiting, Helmet CSP, and TOTP MFA active`);
    console.log(`===============================================`);
  });
}

export { app, server, io };
export default app;
