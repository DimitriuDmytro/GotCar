import { Router, Response } from 'express';
import { ChatService } from '../services/chat.service.js';
import { AuthRequest, requireAuth } from '../middleware/auth.middleware.js';

export const chatRouter = Router();

// Get list of conversations for current user or admin
chatRouter.get('/conversations', requireAuth, async (req: AuthRequest, res: Response, next) => {
  try {
    if (req.user!.role === 'ADMIN') {
      const conversations = await ChatService.getAdminConversations();
      return res.json({ success: true, conversations });
    } else {
      const conversations = await ChatService.getUserConversations(req.user!.id);
      return res.json({ success: true, conversations });
    }
  } catch (error) {
    next(error);
  }
});

// Start or get conversation (optionally with listingId or targetUserId for admin)
chatRouter.post('/conversations', requireAuth, async (req: AuthRequest, res: Response, next) => {
  try {
    const { listingId, subject, targetUserId } = req.body;
    const effectiveUserId = (req.user!.role === 'ADMIN' && targetUserId) ? targetUserId : req.user!.id;
    const conversation = await ChatService.getOrCreateConversation(effectiveUserId, listingId, subject);
    res.json({ success: true, conversation });
  } catch (error) {
    next(error);
  }
});

// Get messages for a conversation
chatRouter.get('/conversations/:id/messages', requireAuth, async (req: AuthRequest, res: Response, next) => {
  try {
    const isAdmin = req.user!.role === 'ADMIN';
    const messages = await ChatService.getMessages(req.params.id, req.user!.id, isAdmin);
    res.json({ success: true, messages });
  } catch (error) {
    next(error);
  }
});

// Send message via REST (also emitted via socket)
chatRouter.post('/conversations/:id/messages', requireAuth, async (req: AuthRequest, res: Response, next) => {
  try {
    const { text, attachmentUrl, attachmentType } = req.body;
    if (!text && !attachmentUrl) {
      return res.status(400).json({ success: false, message: 'Повідомлення не може бути порожнім.' });
    }

    const message = await ChatService.sendMessage({
      conversationId: req.params.id,
      senderId: req.user!.id,
      text: text || '',
      attachmentUrl,
      attachmentType,
    });

    res.status(201).json({ success: true, message });
  } catch (error) {
    next(error);
  }
});
