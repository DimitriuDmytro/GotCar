import { prisma } from '../prisma.js';

export class ChatService {
  static async getOrCreateConversation(userId: string, listingId?: string, subject?: string) {
    let conv = await prisma.conversation.findFirst({
      where: {
        userId,
        ...(listingId ? { listingId } : {}),
      },
      include: {
        listing: {
          select: { id: true, title: true, priceUsd: true, photos: { take: 1 } },
        },
      },
    });

    if (!conv) {
      conv = await prisma.conversation.create({
        data: {
          userId,
          listingId: listingId || null,
          subject: subject || (listingId ? 'Запит щодо автомобіля' : 'Загальне звернення'),
        },
        include: {
          listing: {
            select: { id: true, title: true, priceUsd: true, photos: { take: 1 } },
          },
        },
      });
    }

    return conv;
  }

  static async getUserConversations(userId: string) {
    return prisma.conversation.findMany({
      where: { userId },
      orderBy: { lastMessageAt: 'desc' },
      include: {
        listing: {
          select: { id: true, title: true, priceUsd: true, photos: { take: 1 } },
        },
        messages: {
          take: 1,
          orderBy: { createdAt: 'desc' },
        },
      },
    });
  }

  static async getAdminConversations() {
    return prisma.conversation.findMany({
      orderBy: { lastMessageAt: 'desc' },
      include: {
        user: {
          select: { id: true, email: true, phone: true, profile: true },
        },
        listing: {
          select: { id: true, title: true, priceUsd: true, photos: { take: 1 } },
        },
        messages: {
          take: 1,
          orderBy: { createdAt: 'desc' },
        },
      },
    });
  }

  static async getMessages(conversationId: string, currentUserId: string, isAdmin = false) {
    const conv = await prisma.conversation.findUnique({
      where: { id: conversationId },
    });

    if (!conv) {
      const err: any = new Error('Діалог не знайдено.');
      err.isCustomUserFacing = true;
      err.statusCode = 404;
      throw err;
    }

    if (!isAdmin && conv.userId !== currentUserId) {
      const err: any = new Error('Доступ заборонено.');
      err.isCustomUserFacing = true;
      err.statusCode = 403;
      throw err;
    }

    // Mark messages as read
    if (isAdmin) {
      await prisma.message.updateMany({
        where: { conversationId, isRead: false, senderId: { not: currentUserId } },
        data: { isRead: true },
      });
      await prisma.conversation.update({
        where: { id: conversationId },
        data: { unreadAdminCount: 0 },
      });
    } else {
      await prisma.message.updateMany({
        where: { conversationId, isRead: false, senderId: { not: currentUserId } },
        data: { isRead: true },
      });
      await prisma.conversation.update({
        where: { id: conversationId },
        data: { unreadUserCount: 0 },
      });
    }

    return prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
      include: {
        sender: {
          select: { id: true, email: true, role: true, profile: true },
        },
      },
    });
  }

  static async sendMessage(data: {
    conversationId: string;
    senderId: string;
    text: string;
    attachmentUrl?: string;
    attachmentType?: string;
  }) {
    const conv = await prisma.conversation.findUnique({
      where: { id: data.conversationId },
    });

    if (!conv) {
      const err: any = new Error('Діалог не знайдено.');
      err.isCustomUserFacing = true;
      err.statusCode = 404;
      throw err;
    }

    const sender = await prisma.user.findUnique({
      where: { id: data.senderId },
      select: { id: true, role: true },
    });

    if (!sender) {
      const err: any = new Error('Користувача не знайдено.');
      err.isCustomUserFacing = true;
      err.statusCode = 401;
      throw err;
    }

    if (sender.role !== 'ADMIN' && conv.userId !== sender.id) {
      const err: any = new Error('Доступ до діалогу заборонено.');
      err.isCustomUserFacing = true;
      err.statusCode = 403;
      throw err;
    }

    const message = await prisma.message.create({
      data: {
        conversationId: data.conversationId,
        senderId: data.senderId,
        text: data.text,
        attachmentUrl: data.attachmentUrl || null,
        attachmentType: data.attachmentType || 'NONE',
        isRead: false,
      },
      include: {
        sender: {
          select: { id: true, email: true, role: true, profile: true },
        },
      },
    });

    const isSenderAdmin = message.sender.role === 'ADMIN';

    await prisma.conversation.update({
      where: { id: data.conversationId },
      data: {
        lastMessageText: data.text,
        lastMessageAt: new Date(),
        ...(isSenderAdmin
          ? { unreadUserCount: { increment: 1 } }
          : { unreadAdminCount: { increment: 1 } }),
      },
    });

    return message;
  }
}
