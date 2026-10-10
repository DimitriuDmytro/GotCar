/**
 * Utility functions for image processing and HEIC/HEIF format conversion.
 */

export const ACCEPTED_IMAGE_TYPES =
  'image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif,.HEIC,.HEIF';

export function isHeicFile(file: File): boolean {
  if (!file) return false;
  const name = (file.name || '').toLowerCase();
  const type = (file.type || '').toLowerCase();
  return (
    name.endsWith('.heic') ||
    name.endsWith('.heif') ||
    type === 'image/heic' ||
    type === 'image/heif'
  );
}

/**
 * Converts a HEIC / HEIF file to a high-quality JPEG File object.
 * If the file is not HEIC, it is returned untouched.
 */
export async function convertHeicToJpeg(file: File): Promise<File> {
  if (!isHeicFile(file)) {
    return file;
  }

  // Ensure this only runs in the browser
  if (typeof window === 'undefined') {
    return file;
  }

  try {
    const heic2anyModule = await import('heic2any');
    const heic2any =
      (heic2anyModule as any)?.default?.default ||
      (heic2anyModule as any)?.default ||
      heic2anyModule;

    if (typeof heic2any !== 'function') {
      console.warn('heic2any is not available as a function on client, server will convert.');
      return file;
    }

    const convertedBlobOrBlobs = await heic2any({
      blob: file,
      toType: 'image/jpeg',
      quality: 0.88,
      multiple: false,
    });

    const blob = Array.isArray(convertedBlobOrBlobs)
      ? convertedBlobOrBlobs[0]
      : convertedBlobOrBlobs;

    const baseName = file.name.replace(/\.(heic|heif)$/i, '');
    const newFileName = `${baseName || 'photo'}.jpg`;

    return new File([blob], newFileName, {
      type: 'image/jpeg',
      lastModified: Date.now(),
    });
  } catch (err) {
    console.warn('Client HEIC to JPEG conversion notice (server will convert):', err);
    return file;
  }
}

/**
 * Processes an array or FileList of files, automatically converting any HEIC files to JPEG.
 */
export async function processFilesWithHeicSupport(
  files: FileList | File[]
): Promise<File[]> {
  const fileArray = Array.from(files);
  const processed: File[] = [];

  for (const file of fileArray) {
    try {
      const converted = await convertHeicToJpeg(file);
      processed.push(converted);
    } catch (err) {
      console.warn('Error processing file:', file.name, err);
      processed.push(file);
    }
  }

  return processed;
}
