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
import { authRouter } from './controllers/auth.controller.js';
import { listingsRouter } from './controllers/listings.controller.js';
import { submissionsRouter } from './controllers/submissions.controller.js';
import { interactionRouter } from './controllers/interaction.controller.js';
import { chatRouter } from './controllers/chat.controller.js';
import { vinRouter } from './controllers/vin.controller.js';
import { settingsRouter } from './controllers/settings.controller.js';
import { adminRouter } from './controllers/admin.controller.js';
import { uploadRouter } from './controllers/upload.controller.js';
import { setupChatSocket } from './socket/chat.socket.js';

const app = express();
const server = http.createServer(app);

const FRONTEND_PORT = process.env.FRONTEND_PORT || 3000;
const allowedOrigins = [
  `http://localhost:${FRONTEND_PORT}`,
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://godcar.ua:3000',
  'http://godcar.ua',
  'https://godcar.ua',
];

// Socket.IO configuration
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

setupChatSocket(io);

// Middleware
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Static uploads serving
const projectRoot = process.cwd().endsWith('backend') ? path.resolve(process.cwd(), '..') : process.cwd();
const uploadsDir = path.resolve(projectRoot, 'uploads');
app.use('/uploads', express.static(uploadsDir));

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

// Centralized error handler
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 4000;
server.listen(PORT, () => {
  console.log(`===============================================`);
  console.log(`🚗 GotCar Backend API listening on port ${PORT}`);
  console.log(`📡 Socket.IO server running`);
  console.log(`📁 Uploads served from ${uploadsDir}`);
  console.log(`===============================================`);
});

export { app, server, io };
