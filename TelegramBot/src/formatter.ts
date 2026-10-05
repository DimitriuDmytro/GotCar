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
 * Formats a number with space separators (e.g. 125000 -> "125 000")
 */
export function formatNumber(num: number | null | undefined): string {
  if (num === null || num === undefined || isNaN(num)) return '0';
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/**
 * Translates technical fuel type names into Ukrainian readable labels
 */
export function translateFuel(fuel: string | null | undefined): string {
  if (!fuel) return 'Не вказано';
  const lower = fuel.toLowerCase();
  if (lower.includes('petrol') || lower.includes('бензин')) return 'Бензин';
  if (lower.includes('diesel') || lower.includes('дизель')) return 'Дизель';
  if (lower.includes('electric') || lower.includes('електро')) return 'Електро';
  if (lower.includes('hybrid') || lower.includes('гібрид')) return 'Гібрид';
  if (lower.includes('gas') || lower.includes('lpg') || lower.includes('газ')) return 'Газ / Бензин';
  return fuel;
}

/**
 * Translates gearbox names into Ukrainian readable labels
 */
export function translateGearbox(gearbox: string | null | undefined): string {
  if (!gearbox) return 'Не вказано';
  const lower = gearbox.toLowerCase();
  if (lower.includes('auto') || lower.includes('автомат')) return 'Автомат';
  if (lower.includes('man') || lower.includes('механ')) return 'Механіка';
  if (lower.includes('rob') || lower.includes('робот')) return 'Робот';
  if (lower.includes('var') || lower.includes('варіат')) return 'Варіатор';
  return gearbox;
}

export interface FormattedVehiclePost {
  caption: string;
  keyboard: InlineKeyboard;
  carUrl: string;
  mainPhotoUrl: string | null;
}

/**
 * Formats a listing into a Telegram post according to GodCar specification
 */
export function formatVehiclePost(car: ListingItem): FormattedVehiclePost {
  const brandName = car.brand?.name || '';
  const modelName = car.model?.name || '';
  const carTitle = car.title || `${brandName} ${modelName}`.trim() || 'Автомобіль';

  // Construct car website URL (Telegram requires a valid public FQDN domain, not localhost)
  const carIdentifier = car.slug || car.id;
  let webBase = config.godcarWebUrl;
  if (!webBase || webBase.includes('localhost') || webBase.includes('127.0.0.1')) {
    webBase = 'https://godcar.ua';
  }
  const carUrl = `${webBase.replace(/\/$/, '')}/cars/${encodeURIComponent(carIdentifier)}`;

  // Format price
  const priceUsdFormatted = `$${formatNumber(car.priceUsd)}`;
  const priceUahFormatted = car.priceUah ? ` (~${formatNumber(car.priceUah)} грн)` : '';

  // Mileage
  const mileageFormatted = `${formatNumber(car.mileage)} км`;

  // Engine details
  let engineInfo = '';
  if (car.engineVolume) {
    engineInfo += ` ${car.engineVolume} л`;
  }
  if (car.enginePower) {
    engineInfo += ` (${car.enginePower} к.с.)`;
  }

  // Short description formatting (max 280 characters to keep post compact & fit 1024 caption limit)
  let shortDescription = (car.description || '').trim().replace(/\s+/g, ' ');
  if (shortDescription.length > 280) {
    shortDescription = shortDescription.substring(0, 277).trim() + '...';
  }

  // Pick main photo or first photo
  let mainPhotoUrl: string | null = null;
  if (car.photos && car.photos.length > 0) {
    const mainPhoto = car.photos.find((p) => p.isMain) || car.photos[0];
    mainPhotoUrl = mainPhoto.url || null;
  }

  // Build clean HTML caption
  const lines: string[] = [
    `🚗 <b>${escapeHtml(carTitle)}</b>`,
    ``,
    `💰 <b>Ціна:</b> ${priceUsdFormatted}${priceUahFormatted}`,
    `📅 <b>Рік:</b> ${car.year}`,
    `🛣 <b>Пробіг:</b> ${mileageFormatted}`,
    `⛽️ <b>Паливо:</b> ${translateFuel(car.fuelType)}${engineInfo}`,
    `🕹 <b>Коробка:</b> ${translateGearbox(car.gearbox)}`,
    `📍 <b>Місто:</b> ${escapeHtml(car.city || 'Україна')}`,
  ];

  if (shortDescription) {
    lines.push(``);
    lines.push(`📝 <b>Опис:</b>`);
    lines.push(escapeHtml(shortDescription));
  }

  lines.push(``);
  lines.push(`🌐 <i>Офіційний дилер авто в Україні • GodCar</i>`);

  const caption = lines.join('\n');

  // Inline keyboard button with direct car link
  const keyboard = new InlineKeyboard().url('🔎 Переглянути авто', carUrl);

  return {
    caption,
    keyboard,
    carUrl,
    mainPhotoUrl,
  };
}
