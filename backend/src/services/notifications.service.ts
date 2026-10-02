import { prisma } from '../prisma.js';

export class NotificationService {
  static async createNotification(data: {
    userId: string;
    type: 'NEW_MATCH' | 'PRICE_DROP' | 'NEW_MESSAGE' | 'LISTING_UPDATE' | 'SYSTEM';
    title: string;
    message: string;
    linkUrl?: string;
  }) {
    return prisma.notification.create({
      data: {
        userId: data.userId,
        type: data.type,
        title: data.title,
        message: data.message,
        linkUrl: data.linkUrl || null,
        isRead: false,
      },
    });
  }

  static async getUserNotifications(userId: string) {
    const [items, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.notification.count({
        where: { userId, isRead: false },
      }),
    ]);

    return { items, unreadCount };
  }

  static async markAsRead(id: string, userId: string) {
    return prisma.notification.updateMany({
      where: { id, userId },
      data: { isRead: true },
    });
  }

  static async markAllAsRead(userId: string) {
    return prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  }

  static async notifyPriceDrop(listingId: string, oldPrice: number, newPrice: number, carTitle: string) {
    const favorites = await prisma.favorite.findMany({
      where: { listingId },
      include: {
        user: {
          include: { profile: true },
        },
      },
    });

    const dropAmount = oldPrice - newPrice;
    for (const fav of favorites) {
      if (fav.user.profile?.notificationPriceDrop !== false) {
        await this.createNotification({
          userId: fav.userId,
          type: 'PRICE_DROP',
          title: 'Ціна на збережене авто знизилась! 💰',
          message: `Ціну на ${carTitle} знижено на $${dropAmount.toLocaleString()}. Нова ціна: $${newPrice.toLocaleString()}.`,
          linkUrl: `/cars/${listingId}`,
        });
      }
    }
  }

  static async checkMatchesForNewListing(listing: any) {
    const savedSearches = await prisma.savedSearch.findMany({
      include: {
        user: { include: { profile: true } },
      },
    });

    for (const search of savedSearches) {
      try {
        const criteria = JSON.parse(search.criteria);
        let matches = true;

        if (criteria.brand && criteria.brand.toLowerCase() !== listing.brandId && criteria.brand !== listing.brand?.slug) {
          matches = false;
        }
        if (criteria.priceTo && listing.priceUsd > criteria.priceTo) {
          matches = false;
        }
        if (criteria.yearFrom && listing.year < criteria.yearFrom) {
          matches = false;
        }

        if (matches && search.user.profile?.notificationNewMatch !== false) {
          await this.createNotification({
            userId: search.userId,
            type: 'NEW_MATCH',
            title: 'Знайдено авто за вашим пошуком! 🔔',
            message: `Нове надходження: ${listing.title} за $${listing.priceUsd.toLocaleString()} відповідає пошуку «${search.name}».`,
            linkUrl: `/cars/${listing.id}`,
          });
        }
      } catch (err) {
        // Continue on invalid criteria
      }
    }
  }
}
