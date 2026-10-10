/**
 * Vehicle Normalization Utilities
 * Ensures body types, transmissions, fuel types, aspiration, and drive types
 * are consistently mapped and do not drop or reset when loaded in admin forms.
 */

export function normalizeBodyType(raw?: string | null): string {
  if (!raw) return '';
  const s = raw.trim().toLowerCase();
  if (s === 'suv' || s.includes('кросовер') || s.includes('позашляховик') || s.includes('джип')) return 'SUV';
  if (s === 'sedan' || s.includes('седан')) return 'Sedan';
  if (s === 'hatchback' || s.includes('хетчбек') || s.includes('хетч')) return 'Hatchback';
  if (s === 'coupe' || s.includes('купе')) return 'Coupe';
  if (s === 'wagon' || s.includes('універсал') || s.includes('estate') || s.includes('touring') || s.includes('avant')) return 'Wagon';
  if (s === 'convertible' || s.includes('кабріолет') || s.includes('cabrio') || s.includes('roadster')) return 'Convertible';
  if (s === 'liftback' || s.includes('ліфтбек') || s.includes('sportback')) return 'Liftback';
  if (s === 'minivan' || s.includes('мінівен') || s.includes('вен') || s.includes('van')) return 'Minivan';
  if (s === 'pickup' || s.includes('пікап') || s.includes('truck')) return 'Pickup';
  return raw;
}

export function normalizeGearbox(raw?: string | null): string {
  if (!raw) return '';
  const s = raw.trim().toLowerCase();
  if (s.includes('автомат') || s.includes('automatic') || s.includes('auto') || s === 'at') return 'Автомат';
  if (s.includes('механ') || s.includes('manual') || s === 'mt') return 'Механіка';
  if (s.includes('робот') || s.includes('dsg') || s.includes('dct') || s.includes('pdk') || s.includes('dual-clutch')) return 'Робот';
  if (s.includes('варіат') || s.includes('cvt') || s.includes('variator')) return 'Варіатор';
  return raw;
}

export function normalizeDriveType(raw?: string | null): string {
  if (!raw) return '';
  const s = raw.trim().toLowerCase();
  if (s.includes('передн') || s.includes('fwd') || s.includes('front') || s === '4x2') return 'Передній (FWD)';
  if (s.includes('повн') || s.includes('awd') || s.includes('4wd') || s.includes('4x4') || s.includes('all-wheel')) return 'Повний (AWD/4WD)';
  if (s.includes('задн') || s.includes('rwd') || s.includes('rear')) return 'Задній (RWD)';
  return raw;
}

export function normalizeFuelType(raw?: string | null): string {
  if (!raw) return '';
  const s = raw.trim().toLowerCase();
  if (s.includes('дизель') || s.includes('diesel')) return 'Дизель';
  if (s.includes('plug-in') || s.includes('плагін')) return 'Plug-in Hybrid';
  if (s.includes('гібрид') || s.includes('hybrid') || s.includes('hev') || s.includes('mhev')) return 'Гібрид';
  if (s.includes('електро') || s.includes('electric') || s === 'bev') return 'Електро';
  if (s.includes('газ') || s.includes('lpg') || s.includes('cng') || s.includes('гбо')) return 'Газ / Бензин';
  if (s.includes('бензин') || s.includes('gasoline') || s.includes('petrol')) return 'Бензин';
  return raw;
}

export function normalizeAspiration(raw?: string | null): string {
  if (!raw) return '';
  const s = raw.trim().toLowerCase();
  if (s.includes('немає') || s.includes('none') || s.includes('без наддуву') || s.includes('відсутн') || s.includes('електро') || s.includes('electric')) return 'Немає';
  if (s.includes('бітурбо') || s.includes('bi-turbo') || s.includes('biturbo')) return 'Бітурбо (Bi-Turbo)';
  if (s.includes('твін-турбо') || s.includes('twin-turbo') || s.includes('twinturbo')) return 'Твін-турбо (Twin-Turbo)';
  if (s.includes('компресор') || s.includes('supercharge')) return 'Компресор (Supercharged)';
  if (s.includes('турбо') || s.includes('turbo')) return 'Турбонаддув (Turbo)';
  if (s.includes('атмосфер') || s.includes('naturally') || s.includes('na')) return 'Атмосферний';
  return raw;
}

export function normalizeCondition(raw?: string | null): string {
  if (!raw) return '';
  const s = raw.trim().toLowerCase();
  if (s.includes('ідеал')) return 'Ідеальний';
  if (s.includes('відмін')) return 'Відмінний';
  if (s.includes('хорош')) return 'Хороший';
  if (s.includes('ремонт') || s.includes('пошкодж')) return 'Потребує ремонту';
  return raw;
}
