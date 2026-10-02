import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../prisma.js';

const JWT_SECRET = process.env.JWT_SECRET || 'godcar_super_secret_jwt_key_2026_secure_key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

export class AuthService {
  static generateToken(user: { id: string; email: string; role: string }) {
    return jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN as any,
    });
  }

  static async register(data: {
    email: string;
    password: string;
    phone?: string;
    firstName?: string;
    lastName?: string;
  }) {
    const existing = await prisma.user.findUnique({
      where: { email: data.email.toLowerCase() },
    });

    if (existing) {
      const err: any = new Error('Користувач із цією електронною адресою вже зареєстрований.');
      err.isCustomUserFacing = true;
      err.statusCode = 400;
      throw err;
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await prisma.user.create({
      data: {
        email: data.email.toLowerCase(),
        passwordHash,
        phone: data.phone || null,
        role: 'USER',
        profile: {
          create: {
            firstName: data.firstName || '',
            lastName: data.lastName || '',
          },
        },
      },
      include: {
        profile: true,
      },
    });

    const token = this.generateToken(user);
    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        role: user.role,
        profile: user.profile,
      },
    };
  }

  static async login(email: string, password: string) {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: { profile: true },
    });

    if (!user) {
      const err: any = new Error('Невірний email або пароль.');
      err.isCustomUserFacing = true;
      err.statusCode = 401;
      throw err;
    }

    if (user.status === 'BLOCKED') {
      const err: any = new Error('Ваш акаунт заблоковано адміністрацією.');
      err.isCustomUserFacing = true;
      err.statusCode = 403;
      throw err;
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      const err: any = new Error('Невірний email або пароль.');
      err.isCustomUserFacing = true;
      err.statusCode = 401;
      throw err;
    }

    const token = this.generateToken(user);
    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        role: user.role,
        profile: user.profile,
      },
    };
  }

  static async getMe(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        _count: {
          select: {
            favorites: true,
            likes: true,
            comparisons: true,
            savedSearches: true,
            notifications: { where: { isRead: false } },
          },
        },
      },
    });

    if (!user) {
      const err: any = new Error('Користувача не знайдено.');
      err.isCustomUserFacing = true;
      err.statusCode = 404;
      throw err;
    }

    return {
      id: user.id,
      email: user.email,
      phone: user.phone,
      role: user.role,
      status: user.status,
      profile: user.profile,
      stats: {
        favoritesCount: user._count.favorites,
        likesCount: user._count.likes,
        comparisonsCount: user._count.comparisons,
        savedSearchesCount: user._count.savedSearches,
        unreadNotificationsCount: user._count.notifications,
      },
    };
  }

  static async updateProfile(userId: string, data: {
    firstName?: string;
    lastName?: string;
    city?: string;
    phone?: string;
    notificationEmail?: boolean;
    notificationPush?: boolean;
    notificationPriceDrop?: boolean;
    notificationNewMatch?: boolean;
  }) {
    if (data.phone) {
      await prisma.user.update({
        where: { id: userId },
        data: { phone: data.phone },
      });
    }

    const updatedProfile = await prisma.userProfile.upsert({
      where: { userId },
      update: {
        firstName: data.firstName,
        lastName: data.lastName,
        city: data.city,
        notificationEmail: data.notificationEmail,
        notificationPush: data.notificationPush,
        notificationPriceDrop: data.notificationPriceDrop,
        notificationNewMatch: data.notificationNewMatch,
      },
      create: {
        userId,
        firstName: data.firstName || '',
        lastName: data.lastName || '',
        city: data.city || '',
      },
    });

    return updatedProfile;
  }
}
