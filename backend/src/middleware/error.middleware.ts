import { Request, Response, NextFunction } from 'express';

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Unhandled Application Error:', err);

  const status = err.statusCode || err.status || 500;
  let message = 'Щось пішло не так. Будь ласка, спробуйте ще раз пізніше.';

  if (err.name === 'ZodError') {
    return res.status(400).json({
      success: false,
      message: 'Помилка валідації даних.',
      errors: err.errors,
    });
  }

  if (err.code === 'P2002') {
    message = 'Запис з такими унікальними даними вже існує.';
    return res.status(409).json({ success: false, message });
  }

  if (err.isCustomUserFacing) {
    message = err.message;
  }

  res.status(status).json({
    success: false,
    message,
  });
};
