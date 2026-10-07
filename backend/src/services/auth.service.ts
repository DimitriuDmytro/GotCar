import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../prisma.js';
import {
  generateTotpSecret,
  verifyTotpToken,
  getOtpAuthUrl,
} from '../utils/totp.js';

const JWT_SECRET = process.env.JWT_SECRET || 'godcar_super_secret_jwt_key_2026_secure_key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

export class AuthService {
  static generateToken(user: { id: string; email: string; role: string }) {
    return jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN as any,
    });
  }

  static generateMfaTempToken(userId: string) {
    return jwt.sign({ id: userId, type: 'mfa_pending' }, JWT_SECRET, {
      expiresIn: '5m',
    });
  }

  static async register(data: {
    email: string;
    password: string;
    phone?: string;
    firstName?: string;
    lastName?: string;
    city?: string;
  }) {
    const cleanEmail = data.email?.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      const err: any = new Error('Вкажіть коректну адресу електронної пошти.');
      err.isCustomUserFacing = true;
      err.statusCode = 400;
      throw err;
    }

    if (!data.password || data.password.length < 6) {
      const err: any = new Error('Пароль повинен містити щонайменше 6 символів.');
      err.isCustomUserFacing = true;
      err.statusCode = 400;
      throw err;
    }

    if (!data.firstName || data.firstName.trim().length < 2) {
      const err: any = new Error("Будь ласка, вкажіть ваше ім'я (мінімум 2 символи).");
      err.isCustomUserFacing = true;
      err.statusCode = 400;
      throw err;
    }

    if (!data.lastName || data.lastName.trim().length < 2) {
      const err: any = new Error('Будь ласка, вкажіть ваше прізвище (мінімум 2 символи).');
      err.isCustomUserFacing = true;
      err.statusCode = 400;
      throw err;
    }

    const cleanPhone = data.phone?.trim();
    if (!cleanPhone || cleanPhone.length < 10) {
      const err: any = new Error('Будь ласка, вкажіть дійсний номер телефону (наприклад: +380 50 123 45 67).');
      err.isCustomUserFacing = true;
      err.statusCode = 400;
      throw err;
    }

    const existing = await prisma.user.findUnique({
      where: { email: cleanEmail },
    });

    if (existing) {
      const err: any = new Error('Користувач із цією електронною адресою вже зареєстрований.');
      err.isCustomUserFacing = true;
      err.statusCode = 400;
      throw err;
    }

    if (cleanPhone) {
      const existingPhone = await prisma.user.findFirst({
        where: { phone: cleanPhone },
      });
      if (existingPhone) {
        const err: any = new Error('Користувач із цим номером телефону вже зареєстрований.');
        err.isCustomUserFacing = true;
        err.statusCode = 400;
        throw err;
      }
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await prisma.user.create({
      data: {
        email: cleanEmail,
        passwordHash,
        phone: cleanPhone,
        role: 'USER',
        profile: {
          create: {
            firstName: data.firstName.trim(),
            lastName: data.lastName.trim(),
            city: data.city?.trim() || 'Київ',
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

    if (user.mfaEnabled) {
      return {
        requiresMfa: true,
        tempToken: this.generateMfaTempToken(user.id),
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
        },
      };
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
        mfaEnabled: Boolean(user.mfaEnabled),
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
      mfaEnabled: Boolean(user.mfaEnabled),
      stats: {
        favoritesCount: user._count.favorites,
        likesCount: user._count.likes,
        comparisonsCount: user._count.comparisons,
        savedSearchesCount: user._count.savedSearches,
        unreadNotificationsCount: user._count.notifications,
      },
    };
  }

  static async verifyMfaLogin(tempToken: string, code: string) {
    let payload: any;
    try {
      payload = jwt.verify(tempToken, JWT_SECRET);
    } catch {
      const err: any = new Error('Термін дії сесії MFA вичерпано. Будь ласка, увійдіть знову.');
      err.isCustomUserFacing = true;
      err.statusCode = 401;
      throw err;
    }

    if (payload.type !== 'mfa_pending') {
      const err: any = new Error('Недійсний токен двоетапної перевірки.');
      err.isCustomUserFacing = true;
      err.statusCode = 401;
      throw err;
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.id },
      include: { profile: true },
    });

    if (!user || !user.mfaSecret) {
      const err: any = new Error('Помилка аутентифікації.');
      err.isCustomUserFacing = true;
      err.statusCode = 401;
      throw err;
    }

    const isValid = verifyTotpToken(code, user.mfaSecret);
    if (!isValid) {
      const err: any = new Error('Невірний код двофакторної автентифікації.');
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
        mfaEnabled: true,
      },
    };
  }

  static async setupMfa(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      const err: any = new Error('Користувача не знайдено.');
      err.isCustomUserFacing = true;
      err.statusCode = 404;
      throw err;
    }

    const secret = generateTotpSecret();
    await prisma.user.update({
      where: { id: userId },
      data: { mfaSecret: secret },
    });

    const otpAuthUrl = getOtpAuthUrl(user.email, secret);
    return {
      secret,
      otpAuthUrl,
    };
  }

  static async confirmEnableMfa(userId: string, code: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.mfaSecret) {
      const err: any = new Error('Налаштування MFA не ініційовано.');
      err.isCustomUserFacing = true;
      err.statusCode = 400;
      throw err;
    }

    const isValid = verifyTotpToken(code, user.mfaSecret);
    if (!isValid) {
      const err: any = new Error('Невірний код перевірки. Перевірте час на пристрої та введіть дійсний 6-значний код.');
      err.isCustomUserFacing = true;
      err.statusCode = 400;
      throw err;
    }

    await prisma.user.update({
      where: { id: userId },
      data: { mfaEnabled: true },
    });

    return { success: true, message: 'Двоетапну аутентифікацію (MFA) успішно активовано.' };
  }

  static async disableMfa(userId: string, code: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.mfaSecret || !user.mfaEnabled) {
      const err: any = new Error('MFA не підключено.');
      err.isCustomUserFacing = true;
      err.statusCode = 400;
      throw err;
    }

    const isValid = verifyTotpToken(code, user.mfaSecret);
    if (!isValid) {
      const err: any = new Error('Невірний код підтвердження.');
      err.isCustomUserFacing = true;
      err.statusCode = 400;
      throw err;
    }

    await prisma.user.update({
      where: { id: userId },
      data: { mfaEnabled: false, mfaSecret: null },
    });

    return { success: true, message: 'Двоетапну аутентифікацію (MFA) вимкнено.' };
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
