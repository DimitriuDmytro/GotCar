import { InlineKeyboard } from 'grammy';
import { ListingItem } from './api.js';
import { config } from './config.js';

/**
 * Escapes characters that have special meaning in Telegram HTML parse_mode
 */
export function escapeHtml(text: string | null | undefined): string {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Formats a number with space separators (e.g. 18699 -> "18 699")
 */
export function formatNumber(num: number | null | undefined): string {
  if (num === null || num === undefined || isNaN(num)) return '0';
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/**
 * Creates clean alphanumeric hashtag from text
 */
export function makeHashtag(str: string | null | undefined): string {
  if (!str) return '';
  const cleaned = str.replace(/[^\p{L}\p{N}]/gu, '');
  return cleaned ? `#${cleaned}` : '';
}

/**
 * Translates technical fuel type names into Ukrainian readable labels (lowercase)
 */
export function translateFuel(fuel: string | null | undefined): string {
  if (!fuel) return 'бензин';
  const lower = fuel.toLowerCase();
  if (lower.includes('petrol') || lower.includes('бензин')) return 'бензин';
  if (lower.includes('diesel') || lower.includes('дизель')) return 'дизель';
  if (lower.includes('electric') || lower.includes('електро')) return 'електро';
  if (lower.includes('hybrid') || lower.includes('гібрид')) return 'гібрид';
  if (lower.includes('gas') || lower.includes('lpg') || lower.includes('газ')) return 'газ / бензин';
  return fuel.toLowerCase();
}

/**
 * Translates drive types into clean Ukrainian labels
 */
export function translateDrive(drive: string | null | undefined): string {
  if (!drive) return '';
  const lower = drive.toLowerCase();
  if (lower.includes('передн') || lower.includes('fwd')) return 'Передній привід';
  if (lower.includes('повн') || lower.includes('awd') || lower.includes('4wd')) return 'Повний привід';
  if (lower.includes('задн') || lower.includes('rwd')) return 'Задній привід';
  return drive;
}

/**
 * Formats mileage (e.g. 93000 -> "93к пробіг")
 */
export function formatMileage(mileage: number | null | undefined): string {
  if (!mileage) return '0 км пробіг';
  if (mileage >= 1000) {
    const k = Math.round(mileage / 1000);
    return `${k}к пробіг`;
  }
  return `${mileage} км пробіг`;
}

/**
 * Cleans vehicle description to extract human readable narrative text
 * and truncates safely at sentence boundaries so it fits Telegram limits.
 */
export function cleanDescription(desc: string | null | undefined, maxLen = 320): string {
  if (!desc) return '';
  let clean = desc
    .replace(/Основні характеристики:[\s\S]*?(?=Історія та стан:|$)/i, '')
    .replace(/Історія та стан:\s*/i, '')
    .replace(/^[^\n]*—[^\n]*\n+/i, '')
    .replace(/\r?\n+/g, ' ')
    .trim();

  if (clean.length <= maxLen) return clean;

  const truncated = clean.substring(0, maxLen);
  const lastPeriod = truncated.lastIndexOf('.');
  if (lastPeriod > maxLen * 0.6) {
    return clean.substring(0, lastPeriod + 1).trim();
  }
  const lastSpace = truncated.lastIndexOf(' ');
  if (lastSpace > 0) {
    return clean.substring(0, lastSpace).trim() + '...';
  }
  return truncated.trim() + '...';
}

export interface FormattedVehiclePost {
  caption: string;
  keyboard: InlineKeyboard;
  carUrl: string;
  mainPhotoUrl: string | null;
  photoUrls: string[];
}

/**
 * Formats a listing into a Telegram post according to the user's template
 */
export function formatVehiclePost(car: ListingItem): FormattedVehiclePost {
  const brandName = car.brand?.name || '';
  const modelName = car.model?.name || '';

  // 1. Hashtags: #Hyundai #Tucson
  const brandTag = makeHashtag(brandName);
  const modelTag = makeHashtag(modelName);
  const hashtags = [brandTag, modelTag].filter(Boolean).join(' ');

  // 2. Title: Hyundai Tucson
  let title = `${brandName} ${modelName}`.trim();
  if (!title) {
    title = car.title || 'Автомобіль';
  }

  // 3. Year: 2020 рік (модельний 2021)
  const modelYearMatch =
    car.description?.match(/модельний\s*(\d{4})/i) ||
    car.title?.match(/модельний\s*(\d{4})/i);

  const yearStr = modelYearMatch
    ? `${car.year} рік (модельний ${modelYearMatch[1]})`
    : `${car.year} рік`;

  // 4. Mileage: 93к пробіг
  const mileageStr = formatMileage(car.mileage);

  // 5. Engine & Fuel: 2.0 бензин
  let engineStr = '';
  if (car.engineVolume) {
    const vol = String(car.engineVolume).trim().replace('л', '').trim();
    engineStr += `${vol} `;
  }
  engineStr += translateFuel(car.fuelType);

  // 6. Drive type: Передній привід
  const driveStr = translateDrive(car.driveType);

  // 7. Clean Description
  const desc = cleanDescription(car.description, 320);

  // 8. Location: 📍 м. Київ
  const rawCity = (car.city || 'Київ').trim();
  const cityStr = rawCity.startsWith('м.') ? rawCity : `м. ${rawCity}`;

  // 9. VIN Hashtag: #KM8J23A4XMU386700
  const vinTag = car.vin ? `#${car.vin.trim().toUpperCase()}` : '';

  // 10. Price: 💲 18 699$ 💲
  const priceStr = `💲 ${formatNumber(car.priceUsd)}$ 💲`;

  // 11. Manager & Phone
  const managerStr = `✍️ @${config.managerTelegram}`;
  const phoneStr = `📞 ${config.managerPhone}`;

  // 12. Direct car URL & links
  const carIdentifier = car.id || car.slug || '';
  const webBase = config.godcarWebUrl || 'https://gotcar.com.ua';
  const carUrl = `${webBase.replace(/\/$/, '')}/cars/${encodeURIComponent(carIdentifier)}`;

  const siteLinkHtml = `🌍 <a href="${carUrl}">Детальніше про авто на цьому сайті GotCar</a> 🌍`;
  const postCarLinkHtml = `👉<a href="http://t.me/${config.managerTelegram}">Публікація вашого авто</a>👈`;

  // Assemble caption
  const lines: string[] = [
    hashtags,
    '',
    escapeHtml(title),
    yearStr,
    mileageStr,
    engineStr,
    driveStr,
    '',
    escapeHtml(desc),
    '',
    `📍 ${escapeHtml(cityStr)}`,
  ];

  if (vinTag) {
    lines.push('');
    lines.push(vinTag);
  }

  lines.push('');
  lines.push(priceStr);
  lines.push(managerStr);
  lines.push(phoneStr);
  lines.push('');
  lines.push(siteLinkHtml);
  lines.push('');
  lines.push(postCarLinkHtml);

  let caption = lines.filter((l) => l !== undefined).join('\n');

  // Hard safety check for Telegram 1024 caption limit
  if (caption.length > 1020) {
    const overflow = caption.length - 1000;
    const shorterDesc = cleanDescription(car.description, Math.max(100, 320 - overflow));
    lines[8] = escapeHtml(shorterDesc);
    caption = lines.join('\n');
  }

  // Extract all photos (sorted by isMain and order)
  const rawPhotos: any[] = Array.isArray(car.photos) ? [...car.photos] : [];
  rawPhotos.sort((a, b) => {
    const isMainA = typeof a === 'object' && a?.isMain ? 1 : 0;
    const isMainB = typeof b === 'object' && b?.isMain ? 1 : 0;
    if (isMainA !== isMainB) return isMainB - isMainA;
    const orderA = typeof a === 'object' && typeof a?.order === 'number' ? a.order : 999;
    const orderB = typeof b === 'object' && typeof b?.order === 'number' ? b.order : 999;
    return orderA - orderB;
  });

  const photoUrls: string[] = rawPhotos
    .map((p) => {
      const u = typeof p === 'string' ? p : p?.url;
      if (!u || typeof u !== 'string') return null;
      const trimmed = u.trim();
      if (!trimmed) return null;
      if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
        return trimmed;
      }
      return `${webBase.replace(/\/$/, '')}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
    })
    .filter((u): u is string => Boolean(u));

  const mainPhotoUrl = photoUrls[0] || null;

  // Fallback keyboard with direct link
  const keyboard = new InlineKeyboard().url('🌍 Детальніше на сайті GotCar', carUrl);

  return {
    caption,
    keyboard,
    carUrl,
    mainPhotoUrl,
    photoUrls,
  };
}
