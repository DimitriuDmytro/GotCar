import { Router, Request, Response } from 'express';
import fs from 'fs';
import {
  uploadSingle,
  uploadMultiple,
  uploadVideo,
  verifyFileSignature,
} from '../middleware/upload.middleware.js';
import { uploadLimiter } from '../middleware/rateLimit.middleware.js';

export const uploadRouter = Router();

// Upload a video file
uploadRouter.post('/video', uploadLimiter, (req: Request, res: Response) => {
  uploadVideo(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Відео файл не обрано.' });
    }

    // Verify magic bytes
    const isValid = verifyFileSignature(req.file.path, 'video');
    if (!isValid) {
      try {
        fs.unlinkSync(req.file.path);
      } catch {}
      return res.status(400).json({
        success: false,
        message: 'Неприпустимий формат вмісту відеофайлу (сигнатура не відповідає стандарту MP4/WebM/MOV).',
      });
    }

    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({ success: true, url: fileUrl, filename: req.file.filename });
  });
});

// Upload a single photo
uploadRouter.post('/single', uploadLimiter, (req: Request, res: Response) => {
  uploadSingle(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Файл не обрано.' });
    }

    // Verify magic bytes
    const isValid = verifyFileSignature(req.file.path, 'image');
    if (!isValid) {
      try {
        fs.unlinkSync(req.file.path);
      } catch {}
      return res.status(400).json({
        success: false,
        message: 'Неприпустимий формат вмісту зображення (сигнатура не відповідає стандарту JPG/PNG/WEBP).',
      });
    }

    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({ success: true, url: fileUrl, filename: req.file.filename });
  });
});

// Upload multiple photos
uploadRouter.post('/multiple', uploadLimiter, (req: Request, res: Response) => {
  uploadMultiple(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    const files = (req.files as Express.Multer.File[]) || [];
    if (files.length === 0) {
      return res.status(400).json({ success: false, message: 'Файли не завантажено.' });
    }

    // Verify magic bytes for every file
    const validFiles: Express.Multer.File[] = [];
    for (const f of files) {
      if (!verifyFileSignature(f.path, 'image')) {
        try {
          fs.unlinkSync(f.path);
        } catch {}
      } else {
        validFiles.push(f);
      }
    }

    if (validFiles.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Жоден із завантажених файлів не пройшов перевірку валідності формату зображення.',
      });
    }

    const urls = validFiles.map((f) => `/uploads/${f.filename}`);
    res.json({ success: true, urls });
  });
});
