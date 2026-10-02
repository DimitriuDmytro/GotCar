import { Router, Request, Response } from 'express';
import { uploadSingle, uploadMultiple, uploadVideo } from '../middleware/upload.middleware.js';

export const uploadRouter = Router();

// Upload a video file
uploadRouter.post('/video', (req: Request, res: Response) => {
  uploadVideo(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Відео файл не обрано.' });
    }
    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({ success: true, url: fileUrl, filename: req.file.filename });
  });
});

// Upload a single photo
uploadRouter.post('/single', (req: Request, res: Response) => {
  uploadSingle(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Файл не обрано.' });
    }
    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({ success: true, url: fileUrl, filename: req.file.filename });
  });
});

// Upload multiple photos
uploadRouter.post('/multiple', (req: Request, res: Response) => {
  uploadMultiple(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    const files = (req.files as Express.Multer.File[]) || [];
    if (files.length === 0) {
      return res.status(400).json({ success: false, message: 'Файли не завантажено.' });
    }
    const urls = files.map((f) => `/uploads/${f.filename}`);
    res.json({ success: true, urls });
  });
});
