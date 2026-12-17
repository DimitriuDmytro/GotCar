export const SITE_NAME = 'GotCar';
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://gotcar.com.ua').replace(/\/$/, '');

export interface ContactInfo {
  phone: string;
  whatsapp: string;
  viber: string;
  telegram: string;
  instagram: string;
  threads: string;
  email: string;
  address: string;
  workingHours: string;
}

/** Реальні контакти компанії. Показуються, якщо налаштування з бази тимчасово недоступні. */
export const DEFAULT_CONTACTS: ContactInfo = {
  phone: '+380 99 491 42 88',
  whatsapp: 'https://wa.me/380994914288',
  viber: 'viber://chat?number=%2B380994914288',
  telegram: 'https://t.me/gotcarofficial',
  instagram: 'https://www.instagram.com/gotcar.official',
  threads: 'https://www.threads.net/@gotcar.official',
  email: 'gotcarofficial@gmail.com',
  address: '',
  workingHours: 'Пн-Сб: 09:00 - 20:00, Нд: 10:00 - 18:00',
};

/** Особистий чат менеджера. `telegram` у контактах — це канал, туди не можна написати. */
export const MANAGER_TELEGRAM = 'https://t.me/gotcarmanager';

export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;

export const managerLink = (text?: string) =>
  text ? `${MANAGER_TELEGRAM}?text=${encodeURIComponent(text)}` : MANAGER_TELEGRAM;
