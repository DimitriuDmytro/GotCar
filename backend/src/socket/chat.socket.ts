import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { prisma } from '../prisma.js';
import { ChatService } from '../services/chat.service.js';

const JWT_SECRET = process.env.JWT_SECRET || 'godcar_super_secret_jwt_key_2026_secure_key';

export function setupChatSocket(io: Server) {
  // Socket authentication middleware
  io.use((socket: Socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];
    if (!token) {
      return next(new Error('Authentication token required'));
    }

    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { id: string; email: string; role: string };
      socket.data.user = decoded;
      next();
    } catch (err) {
      next(new Error('Invalid authentication token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const user = socket.data.user;
    console.log(`🔌 Socket connected: User ${user.email} (${user.id})`);

    // Join user's personal room for direct notifications
    socket.join(`user_${user.id}`);
    if (user.role === 'ADMIN') {
      socket.join('admin_room');
    }

    // Join specific conversation room with authorization check
    socket.on('conversation:join', async (conversationId: string) => {
      try {
        if (!conversationId) return;

        if (user.role !== 'ADMIN') {
          const conv = await prisma.conversation.findUnique({
            where: { id: conversationId },
            select: { userId: true },
          });
          if (!conv || conv.userId !== user.id) {
            socket.emit('error', { message: 'Доступ до діалогу заборонено.' });
            return;
          }
        }

        socket.join(`conv_${conversationId}`);
        console.log(`User ${user.id} joined conv_${conversationId}`);
      } catch (err) {
        console.error('Error joining conversation room:', err);
      }
    });

    // Leave conversation room
    socket.on('conversation:leave', (conversationId: string) => {
      if (conversationId) {
        socket.leave(`conv_${conversationId}`);
      }
    });

    // Send real-time message
    socket.on('message:send', async (data: {
      conversationId: string;
      text: string;
      attachmentUrl?: string;
      attachmentType?: string;
    }) => {
      try {
        const message = await ChatService.sendMessage({
          conversationId: data.conversationId,
          senderId: user.id,
          text: data.text,
          attachmentUrl: data.attachmentUrl,
          attachmentType: data.attachmentType,
        });

        // Broadcast to all participants in this conversation
        io.to(`conv_${data.conversationId}`).emit('message:receive', message);

        // Notify admins if sent by user
        if (user.role !== 'ADMIN') {
          io.to('admin_room').emit('conversation:updated', {
            conversationId: data.conversationId,
            lastMessage: message,
          });
        }
      } catch (err) {
        console.error('Socket message:send error:', err);
        socket.emit('error', { message: 'Помилка надсилання повідомлення.' });
      }
    });

    // Typing indicators
    socket.on('typing:start', (data: { conversationId: string }) => {
      socket.to(`conv_${data.conversationId}`).emit('typing:start', {
        userId: user.id,
        conversationId: data.conversationId,
      });
    });

    socket.on('typing:stop', (data: { conversationId: string }) => {
      socket.to(`conv_${data.conversationId}`).emit('typing:stop', {
        userId: user.id,
        conversationId: data.conversationId,
      });
    });

    socket.on('disconnect', () => {
      console.log(`❌ Socket disconnected: User ${user.id}`);
    });
  });
}
