import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

const projectRoot = process.cwd().endsWith('backend') ? path.resolve(process.cwd(), '..') : process.cwd();
export const uploadsDir = path.resolve(projectRoot, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Strictly whitelisted extensions and MIME types
const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const ALLOWED_VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov', '.m4v']);
const ALLOWED_VIDEO_MIMES = new Set(['video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v']);

// Dangerous executable patterns
const DANGEROUS_EXT_REGEX = /\.(php|phtml|phar|exe|sh|bat|cmd|js|mjs|ts|py|pl|cgi|asp|aspx|jsp|html|htm|svg|jar|bin|dll|vbs)$/i;

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    // Generate unpredictable cryptographically secure random filename
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_IMAGE_EXTS.has(ext) || ALLOWED_VIDEO_EXTS.has(ext) ? ext : '.bin';
    const uuid = crypto.randomUUID();
    cb(null, `godcar-${uuid}${safeExt}`);
  },
});

const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const ext = path.extname(file.originalname).toLowerCase();

  // Reject suspicious double extensions or dangerous files
  if (DANGEROUS_EXT_REGEX.test(file.originalname.toLowerCase())) {
    return cb(new Error('Завантаження виконуваних файлів суворо заборонено.'));
  }

  // Strictly enforce BOTH MIME and extension match
  if (ALLOWED_IMAGE_MIMES.has(file.mimetype) && ALLOWED_IMAGE_EXTS.has(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Дозволені лише файли у форматі JPG, JPEG, PNG або WEBP.'));
  }
};

const videoFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const ext = path.extname(file.originalname).toLowerCase();

  if (DANGEROUS_EXT_REGEX.test(file.originalname.toLowerCase())) {
    return cb(new Error('Завантаження виконуваних файлів суворо заборонено.'));
  }

  // Strictly enforce BOTH MIME and extension match
  if (ALLOWED_VIDEO_MIMES.has(file.mimetype) && ALLOWED_VIDEO_EXTS.has(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Дозволені лише відео у форматі MP4, WebM або MOV.'));
  }
};

export function verifyFileSignature(filePath: string, expectedType: 'image' | 'video'): boolean {
  try {
    const resolved = path.resolve(filePath);
    if (!resolved.startsWith(uploadsDir)) {
      return false;
    }

    if (!fs.existsSync(resolved)) return false;

    const fd = fs.openSync(resolved, 'r');
    const buffer = Buffer.alloc(32);
    const bytesRead = fs.readSync(fd, buffer, 0, 32, 0);
    fs.closeSync(fd);

    if (bytesRead < 4) return false;

    if (expectedType === 'image') {
      // JPEG: FF D8 FF
      if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
        return true;
      }
      // PNG: 89 50 4E 47 0D 0A 1A 0A
      if (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47
      ) {
        return true;
      }
      // WEBP: RIFF....WEBP (52 49 46 46 .... 57 45 42 50)
      if (
        buffer[0] === 0x52 &&
        buffer[1] === 0x49 &&
        buffer[2] === 0x46 &&
        buffer[3] === 0x46 &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      ) {
        return true;
      }
      return false;
    }

    if (expectedType === 'video') {
      // MP4 / MOV / M4V: ftyp box within first 24 bytes
      const headerStr = buffer.toString('latin1');
      if (headerStr.includes('ftyp') || headerStr.includes('moov')) {
        return true;
      }
      // WEBM: 1A 45 DF A3 (EBML)
      if (
        buffer[0] === 0x1a &&
        buffer[1] === 0x45 &&
        buffer[2] === 0xdf &&
        buffer[3] === 0xa3
      ) {
        return true;
      }
      return false;
    }

    return false;
  } catch {
    return false;
  }
}

export const uploadSingle = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 15 * 1024 * 1024, // 15MB
  },
}).single('file');

export const uploadVideo = multer({
  storage,
  fileFilter: videoFilter,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB
  },
}).single('video');

export const uploadMultiple = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 15 * 1024 * 1024, // 15MB per file
    files: 20, // Max 20 photos
  },
}).array('photos', 20);
