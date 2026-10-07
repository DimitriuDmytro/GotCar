import { Request, Response, NextFunction } from 'express';

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  // Log full error details server-side only
  console.error('[GotCar Error Log]', {
    timestamp: new Date().toISOString(),
    path: req.originalUrl,
    method: req.method,
    ip: req.ip,
    name: err.name,
    message: err.message,
    code: err.code,
    stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
  });

  const status = Number(err.statusCode) || Number(err.status) || 500;
  let message = 'Щось пішло не так. Будь ласка, спробуйте ще раз пізніше.';

  // Safe validation errors
  if (err.name === 'ZodError') {
    return res.status(400).json({
      success: false,
      message: 'Помилка валідації вхідних даних.',
      errors: Array.isArray(err.errors)
        ? err.errors.map((e: any) => ({ path: e.path?.join('.'), message: e.message }))
        : undefined,
    });
  }

  // Safe Prisma unique constraint error
  if (err.code === 'P2002') {
    return res.status(409).json({
      success: false,
      message: 'Запис з такими унікальними даними вже існує в системі.',
    });
  }

  // Safe Multer error
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'Розмір файлу перевищує максимально допустимий ліміт.',
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Перевищено кількість файлів для одночасного завантаження.',
      });
    }
    return res.status(400).json({
      success: false,
      message: 'Помилка завантаження файлу.',
    });
  }

  // Whitelisted custom user-facing errors
  if (err.isCustomUserFacing && typeof err.message === 'string') {
    // Sanitize: ensure no database queries, server paths or secrets leak
    const isSensitive =
      /SELECT|INSERT|UPDATE|DELETE|prisma|sqlite|\.ts|\.js|passwordHash|secret|token|\\|\//i.test(
        err.message
      );
    if (!isSensitive) {
      message = err.message;
    }
  }

  res.status(status).json({
    success: false,
    message,
  });
};
