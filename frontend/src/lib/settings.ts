import { unstable_cache } from 'next/cache';
import { getSupabaseAdmin } from './supabaseServer';
import { ContactInfo, DEFAULT_CONTACTS } from './site';

export const DEFAULT_USD_RATE = 41.5;

const CONTACT_KEYS = Object.keys(DEFAULT_CONTACTS) as (keyof ContactInfo)[];

const loadContacts = unstable_cache(
  async (): Promise<ContactInfo> => {
    const { data, error } = await getSupabaseAdmin({ forCache: true })
      .from('ContactSettings')
      .select(CONTACT_KEYS.join(', '))
      .eq('id', 'default')
      .maybeSingle();
    if (error) throw new Error(error.message);

    const row = (data || {}) as Partial<ContactInfo>;
    const result = { ...DEFAULT_CONTACTS };
    for (const key of CONTACT_KEYS) {
      // Адреса може бути порожньою навмисно, решту порожніх полів доповнюємо.
      if (row[key] || (key === 'address' && typeof row[key] === 'string')) result[key] = row[key] as string;
    }
    return result;
  },
  ['contact-settings'],
  { tags: ['settings'], revalidate: 300 }
);

/** Контакти для шапки, футера та сторінок. Ніколи не падає: у гіршому разі віддає дані з коду. */
export async function getContacts(): Promise<ContactInfo> {
  try {
    return await loadContacts();
  } catch {
    return DEFAULT_CONTACTS;
  }
}

const loadMarkupUsd = unstable_cache(
  async (): Promise<number> => {
    const { data, error } = await getSupabaseAdmin({ forCache: true })
      .from('SiteSettings')
      .select('usdToUahRate, showViewsToPublic')
      .eq('id', 'markup_config')
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return 100;
    return data.showViewsToPublic ? Math.max(0, Number(data.usdToUahRate) || 0) : 0;
  },
  ['markup-usd'],
  { tags: ['settings'], revalidate: 300 }
);

/** Автоматична націнка GotCar у доларах. 0, якщо її вимкнено в адмінці. */
export async function getMarkupUsd(): Promise<number> {
  try {
    return await loadMarkupUsd();
  } catch {
    return 100;
  }
}

/** Курс долара з адмінки. */
export async function getUsdRate(): Promise<number> {
  try {
    const { data } = await getSupabaseAdmin()
      .from('SiteSettings')
      .select('usdToUahRate')
      .eq('id', 'default')
      .maybeSingle();
    return Number(data?.usdToUahRate) || DEFAULT_USD_RATE;
  } catch {
    return DEFAULT_USD_RATE;
  }
}
