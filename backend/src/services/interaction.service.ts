import { prisma } from '../prisma.js';

export class FavoritesService {
  static async toggle(userId: string, listingId: string) {
    const existing = await prisma.favorite.findUnique({
      where: { userId_listingId: { userId, listingId } },
    });

    if (existing) {
      await prisma.favorite.delete({
        where: { id: existing.id },
      });
      const count = await prisma.favorite.count({ where: { listingId } });
      return { isFavorite: false, count };
    } else {
      await prisma.favorite.create({
        data: { userId, listingId },
      });
      const count = await prisma.favorite.count({ where: { listingId } });
      return { isFavorite: true, count };
    }
  }

  static async getUserFavorites(userId: string) {
    const favorites = await prisma.favorite.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        listing: {
          include: {
            brand: true,
            model: true,
            photos: { orderBy: [{ isMain: 'desc' }, { order: 'asc' }] },
            _count: { select: { likes: true, favorites: true } },
          },
        },
      },
    });

    return favorites.map((f) => ({
      ...f.listing,
      likesCount: f.listing._count.likes,
      favoritesCount: f.listing._count.favorites,
      isFavorite: true,
      isLiked: false, // Can be augmented if needed
    }));
  }
}

export class LikesService {
  static async toggle(userId: string, listingId: string) {
    const existing = await prisma.like.findUnique({
      where: { userId_listingId: { userId, listingId } },
    });

    if (existing) {
      await prisma.like.delete({
        where: { id: existing.id },
      });
      const count = await prisma.like.count({ where: { listingId } });
      return { isLiked: false, count };
    } else {
      await prisma.like.create({
        data: { userId, listingId },
      });
      const count = await prisma.like.count({ where: { listingId } });
      return { isLiked: true, count };
    }
  }

  static async getUserLiked(userId: string) {
    const likes = await prisma.like.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        listing: {
          include: {
            brand: true,
            model: true,
            photos: { orderBy: [{ isMain: 'desc' }, { order: 'asc' }] },
            _count: { select: { likes: true, favorites: true } },
          },
        },
      },
    });

    return likes.map((l) => ({
      ...l.listing,
      likesCount: l.listing._count.likes,
      favoritesCount: l.listing._count.favorites,
      isFavorite: false,
      isLiked: true,
    }));
  }
}

export class ComparisonService {
  static async toggle(userId: string, listingId: string) {
    const existing = await prisma.comparison.findUnique({
      where: { userId_listingId: { userId, listingId } },
    });

    if (existing) {
      await prisma.comparison.delete({ where: { id: existing.id } });
      return { inComparison: false };
    } else {
      const currentCount = await prisma.comparison.count({ where: { userId } });
      if (currentCount >= 3) {
        const err: any = new Error('Можна порівнювати максимум 3 автомобілі одночасно.');
        err.isCustomUserFacing = true;
        err.statusCode = 400;
        throw err;
      }

      await prisma.comparison.create({
        data: { userId, listingId },
      });
      return { inComparison: true };
    }
  }

  static async getUserComparisons(userId: string) {
    const items = await prisma.comparison.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 3,
      include: {
        listing: {
          include: {
            brand: true,
            model: true,
            photos: { orderBy: [{ isMain: 'desc' }, { order: 'asc' }] },
          },
        },
      },
    });

    return items.map((c) => c.listing);
  }

  static async clear(userId: string) {
    await prisma.comparison.deleteMany({ where: { userId } });
    return { success: true };
  }
}

export class SavedSearchesService {
  static async create(userId: string, name: string, criteria: any) {
    return prisma.savedSearch.create({
      data: {
        userId,
        name: name || 'Збережений пошук',
        criteria: typeof criteria === 'string' ? criteria : JSON.stringify(criteria),
      },
    });
  }

  static async list(userId: string) {
    const items = await prisma.savedSearch.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    return items.map((item) => ({
      ...item,
      parsedCriteria: JSON.parse(item.criteria),
    }));
  }

  static async delete(id: string, userId: string) {
    return prisma.savedSearch.deleteMany({
      where: { id, userId },
    });
  }
}
