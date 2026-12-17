import { getSupabaseAdmin } from './supabaseServer';

const BUCKET = 'uploads';

export type ImageKind = 'jpg' | 'png' | 'webp' | 'gif' | 'avif' | 'heic';

const CONTENT_TYPES: Record<ImageKind, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
  heic: 'image/heic',
};

/** Тип визначаємо за вмістом файлу: розширення і Content-Type надсилає клієнт, їм вірити не можна. */
export function detectImage(buffer: Buffer): ImageKind | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  if (buffer.readUInt32BE(0) === 0x89504e47) return 'png';
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  if (buffer.toString('ascii', 0, 4) === 'GIF8') return 'gif';
  if (buffer.toString('ascii', 4, 8) === 'ftyp') {
    const brand = buffer.toString('ascii', 8, 12);
    if (brand === 'avif' || brand === 'avis') return 'avif';
    if (['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1', 'heim', 'heis'].includes(brand)) return 'heic';
  }
  return null;
}

export function randomName(prefix: string, ext: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${ext}`;
}

/** Завантажує файл у публічний бакет і повертає посилання. Кидає помилку, якщо сховище відмовило. */
export async function storeFile(path: string, buffer: Buffer, contentType: string): Promise<string> {
  const supabase = getSupabaseAdmin();
  const upload = () =>
    supabase.storage.from(BUCKET).upload(path, buffer, {
      contentType,
      // Ім'я файлу унікальне, тож браузер може тримати його в кеші рік.
      cacheControl: '31536000',
      upsert: false,
    });

  let { error } = await upload();
  if (error && /bucket not found/i.test(error.message)) {
    await supabase.storage.createBucket(BUCKET, { public: true });
    ({ error } = await upload());
  }
  if (error) throw new Error(error.message);

  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Перевіряє, за потреби конвертує з HEIC і зберігає одне фото. */
export async function storeImage(source: Buffer): Promise<string> {
  let buffer = source;
  let kind = detectImage(buffer);
  if (!kind) throw new Error('Підтримуються лише фото у форматах JPG, PNG, WEBP або HEIC.');

  if (kind === 'heic') {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const convert = require('heic-convert');
    buffer = Buffer.from(await convert({ buffer, format: 'JPEG', quality: 0.88 }));
    kind = 'jpg';
  }

  return storeFile(`cars/${randomName('car', kind)}`, buffer, CONTENT_TYPES[kind]);
}
