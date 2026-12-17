'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, ImagePlus, Loader2, Send, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { trackEvent } from '@/lib/analytics';
import { ACCEPTED_IMAGE_TYPES } from '@/lib/imageUtils';
import { managerLink } from '@/lib/site';

const YEARS = Array.from({ length: new Date().getFullYear() + 1 - 1980 }, (_, i) => new Date().getFullYear() - i);
const MAX_PHOTOS = 20;

type Field = 'brand' | 'model' | 'year' | 'mileage' | 'price' | 'city' | 'customs' | 'accident' | 'name' | 'phone' | 'vin';
type Errors = Partial<Record<Field, string>>;

const digits = (value: FormDataEntryValue | null) => Number(String(value || '').replace(/[^\d]/g, ''));

/** Пробіг в Україні пишуть у тисячах. «188» — це 188 000 км, «188000» теж. */
const toKm = (value: FormDataEntryValue | null) => {
  const n = digits(value);
  return n > 0 && n < 2000 ? n * 1000 : n;
};

function validate(data: FormData): Errors {
  const errors: Errors = {};
  const text = (key: string) => String(data.get(key) || '').trim();
  if (!text('brand')) errors.brand = 'Вкажіть марку';
  if (!text('model')) errors.model = 'Вкажіть модель';
  if (!text('year')) errors.year = 'Оберіть рік';
  if (!digits(data.get('mileage'))) errors.mileage = 'Вкажіть пробіг';
  if (!digits(data.get('price'))) errors.price = 'Вкажіть ціну';
  if (!text('city')) errors.city = 'Вкажіть місто';
  if (!text('customs')) errors.customs = 'Оберіть варіант';
  if (!text('accident')) errors.accident = 'Оберіть варіант';
  if (!text('name')) errors.name = 'Вкажіть імʼя';
  const phone = text('phone').replace(/\D/g, '');
  if (phone.length < 10 || phone.length > 13) errors.phone = 'Перевірте номер, наприклад 099 123 45 67';
  const vin = text('vin').replace(/\s/g, '');
  if (vin && !/^[A-HJ-NPR-Z0-9]{17}$/i.test(vin)) errors.vin = 'VIN має 17 символів, без літер I, O та Q';
  return errors;
}

export function SellForm({ markupUsd }: { markupUsd: number }) {
  const { user } = useAuth();
  const formRef = useRef<HTMLFormElement>(null);
  const [brands, setBrands] = useState<{ name: string; models: { name: string }[] }[]>([]);
  const [brand, setBrand] = useState('');
  const [accident, setAccident] = useState('');
  const [price, setPrice] = useState(0);
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(0);
  const [photoError, setPhotoError] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [serverError, setServerError] = useState('');
  const [sentCar, setSentCar] = useState('');

  useEffect(() => {
    api.getBrands().then((res) => res.brands && setBrands(res.brands)).catch(() => {});
  }, []);

  const models = brands.find((b) => b.name.toLowerCase() === brand.trim().toLowerCase())?.models || [];

  const clearError = (name: string) => {
    if (errors[name as Field]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const addPhotos = async (files: File[]) => {
    const batch = files.slice(0, MAX_PHOTOS - photos.length);
    if (!batch.length) return;
    setPhotoError('');
    setUploading(batch.length);
    try {
      const res = await api.uploadPhotos(batch);
      setPhotos((prev) => [...prev, ...res.urls].slice(0, MAX_PHOTOS));
      if (res.urls.length < batch.length) setPhotoError('Не всі фото завантажились. Спробуйте додати їх ще раз.');
    } catch (error: any) {
      setPhotoError(`${error.message || 'Фото не завантажились.'} Можна надіслати заявку без них.`);
    } finally {
      setUploading(0);
    }
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const found = validate(data);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      if (found.vin) formRef.current?.querySelector('details')?.setAttribute('open', '');
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    const text = (key: string) => String(data.get(key) || '').trim();
    const car = `${text('brand')} ${text('model')}, ${text('year')}`;
    setStatus('sending');
    setServerError('');
    try {
      await api.submitVehicle({
        name: text('name'),
        phone: text('phone'),
        contactMethod: text('contactMethod'),
        brand: text('brand'),
        model: text('model'),
        year: Number(text('year')),
        mileage: toKm(data.get('mileage')),
        price: digits(data.get('price')),
        city: text('city'),
        vin: text('vin').replace(/\s/g, ''),
        description: text('description'),
        photos,
        // Тільки відповіді продавця. Решту характеристик менеджер уточнює сам, а не підставляє форма.
        specs: {
          fuelType: text('fuelType') || null,
          gearbox: text('gearbox') || null,
          engineVolume: text('engineVolume').replace(',', '.') || null,
          isCustomsCleared: text('customs') === 'yes',
          hasAccident: { yes: true, no: false }[text('accident')] ?? null,
          accidentDescription: text('accident') === 'unknown' ? 'Продавець не знає, чи було ДТП' : text('accidentDescription') || null,
        },
      });
      setSentCar(car);
      setStatus('sent');
      trackEvent('CONVERSION', 'SELL_FORM_SENT', car);
      window.scrollTo({ top: 0 });
    } catch (error: any) {
      setServerError(error.message || 'Заявку не надіслано. Перевірте інтернет і спробуйте ще раз.');
      setStatus('idle');
    }
  };

  if (status === 'sent') {
    return (
      <div role="status" className="rounded-3xl border border-emerald-300 bg-emerald-50 p-6 sm:p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white">
          <Check className="h-6 w-6" aria-hidden />
        </span>
        <h2 className="mt-5 text-2xl font-bold">Заявку отримали</h2>
        <p className="mt-2 max-w-prose text-lg leading-relaxed text-slate-800">
          {sentCar}. Менеджер перегляне дані та звʼяжеться з вами, щоб уточнити деталі. До розмови з вами оголошення не зʼявиться на сайті.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <a href={managerLink(`Добрий день! Пишу щодо заявки на продаж: ${sentCar}`)} target="_blank" rel="noopener noreferrer" className="btn-primary">
            <Send className="h-5 w-5" aria-hidden />
            Написати менеджеру в Telegram
          </a>
          <button type="button" onClick={() => window.location.reload()} className="btn-secondary">Додати ще одне авто</button>
        </div>
      </div>
    );
  }

  const fieldProps = (name: Field) => ({
    id: `sell-${name}`,
    name,
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `sell-${name}-error` : undefined,
    className: `field ${errors[name] ? '!border-red-600' : ''}`,
  });
  const error = (name: Field) =>
    errors[name] && <p id={`sell-${name}-error`} className="mt-1.5 text-sm font-medium text-red-700">{errors[name]}</p>;

  const radios = (name: Field, legend: string, options: [string, string][], onPick?: (value: string) => void) => (
    <fieldset>
      <legend className="label">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([value, label]) => (
          <label key={value} className="cursor-pointer">
            <input type="radio" name={name} value={value} onChange={() => onPick?.(value)} className="peer sr-only" />
            <span className={`flex min-h-12 items-center rounded-2xl border px-5 font-medium peer-checked:border-godcar-blue peer-checked:bg-godcar-blue peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-godcar-blue ${errors[name] ? 'border-red-600' : 'border-slate-300 hover:border-slate-400'}`}>
              {label}
            </span>
          </label>
        ))}
      </div>
      {error(name)}
    </fieldset>
  );

  return (
    <form ref={formRef} onSubmit={submit} onChange={(e) => clearError((e.target as HTMLInputElement).name)} noValidate className="space-y-9">
      <section aria-labelledby="sell-car" className="space-y-5">
        <h2 id="sell-car" className="text-xl font-bold">Про авто</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="sell-brand" className="label">Марка</label>
            <input {...fieldProps('brand')} list="sell-brands" value={brand} onChange={(e) => setBrand(e.target.value)} autoComplete="off" placeholder="Volkswagen" />
            <datalist id="sell-brands">{brands.map((b) => <option key={b.name} value={b.name} />)}</datalist>
            {error('brand')}
          </div>
          <div>
            <label htmlFor="sell-model" className="label">Модель</label>
            <input {...fieldProps('model')} list="sell-models" autoComplete="off" placeholder="Passat" />
            <datalist id="sell-models">{models.map((m) => <option key={m.name} value={m.name} />)}</datalist>
            {error('model')}
          </div>
          <div>
            <label htmlFor="sell-year" className="label">Рік випуску</label>
            <select {...fieldProps('year')} defaultValue="">
              <option value="" disabled>Оберіть</option>
              {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
            {error('year')}
          </div>
          <div>
            <label htmlFor="sell-mileage" className="label">Пробіг, тис. км</label>
            <input {...fieldProps('mileage')} inputMode="numeric" autoComplete="off" placeholder="188" />
            {error('mileage')}
          </div>
          <div>
            <label htmlFor="sell-price" className="label">Скільки хочете отримати, $</label>
            <input {...fieldProps('price')} inputMode="numeric" autoComplete="off" placeholder="8500" onChange={(e) => setPrice(digits(e.target.value))} />
            {error('price')}
            {markupUsd > 0 && !errors.price && (
              <p className="mt-1.5 text-sm text-slate-600">
                {price > 0
                  ? `На сайті буде $${(price + markupUsd).toLocaleString('uk-UA')}: це ваша ціна плюс $${markupUsd} націнки GotCar.`
                  : `До ціни на сайті додаємо $${markupUsd} націнки GotCar.`}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="sell-city" className="label">Де стоїть авто</label>
            <input {...fieldProps('city')} key={`city-${user?.id}`} defaultValue={user?.profile?.city || ''} autoComplete="address-level2" placeholder="Чернівці" />
            {error('city')}
          </div>
        </div>
        {radios('customs', 'Розмитнене в Україні?', [['yes', 'Так'], ['no', 'Ні']])}
        {radios('accident', 'Чи було ДТП або ремонт кузова?', [['no', 'Ні'], ['yes', 'Так'], ['unknown', 'Не знаю']], setAccident)}
        {accident === 'yes' && (
          <div>
            <label htmlFor="sell-accident-text" className="label">Що було пошкоджено і що вже зроблено</label>
            <textarea id="sell-accident-text" name="accidentDescription" rows={3} className="field h-auto py-3" placeholder="Наприклад: удар у праве заднє крило, крило рихтоване й фарбоване" />
            <p className="mt-1.5 text-sm text-slate-600">Це побачить покупець. Авто з чесним описом не треба пояснювати на огляді.</p>
          </div>
        )}
      </section>

      <section aria-labelledby="sell-photos" className="space-y-4">
        <h2 id="sell-photos" className="text-xl font-bold">
          Фото <span className="font-normal text-slate-600">(можна пізніше)</span>
        </h2>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {photos.map((url, i) => (
            <div key={url} className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={`Фото ${i + 1}`} className="h-full w-full object-cover" />
              <button type="button" onClick={() => setPhotos((prev) => prev.filter((p) => p !== url))} aria-label={`Прибрати фото ${i + 1}`} className="absolute right-1 top-1 flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black">
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <label className={`flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-slate-400 px-2 text-center text-sm font-medium text-slate-700 focus-within:border-godcar-blue hover:border-godcar-blue hover:text-godcar-blue ${photos.length ? '' : 'max-sm:col-span-3 max-sm:aspect-[5/2] sm:col-span-2 sm:aspect-auto sm:min-h-28'}`}>
              {uploading ? <Loader2 className="h-6 w-6 animate-spin" aria-hidden /> : <ImagePlus className="h-6 w-6" aria-hidden />}
              <span aria-live="polite">{uploading ? `Завантажуємо ${uploading}…` : 'Додати фото'}</span>
              <input
                type="file"
                multiple
                accept={ACCEPTED_IMAGE_TYPES}
                disabled={uploading > 0}
                className="sr-only"
                onChange={(e) => {
                  addPhotos(Array.from(e.target.files || []));
                  e.target.value = '';
                }}
              />
            </label>
          )}
        </div>
        {photoError && <p role="alert" className="text-sm font-medium text-red-700">{photoError}</p>}
      </section>

      <details className="group border-y border-slate-200">
        <summary className="flex min-h-14 cursor-pointer items-center font-semibold hover:text-godcar-blue">VIN, двигун і опис, якщо є хвилина</summary>
        <div className="grid gap-5 pb-6 pt-2 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="sell-vin" className="label">VIN-код</label>
            <input {...fieldProps('vin')} autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={20} className={`${fieldProps('vin').className} uppercase placeholder:normal-case`} placeholder="17 символів із техпаспорта" />
            {error('vin')}
          </div>
          <div>
            <label htmlFor="sell-fuel" className="label">Паливо</label>
            <select id="sell-fuel" name="fuelType" className="field">
              <option value="">Не вказано</option>
              {['Бензин', 'Дизель', 'Газ / Бензин', 'Гібрид', 'Електро'].map((v) => <option key={v}>{v}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="sell-engine" className="label">Обʼєм двигуна, л</label>
            <input id="sell-engine" name="engineVolume" inputMode="decimal" autoComplete="off" className="field" placeholder="2.0" />
          </div>
          <div>
            <label htmlFor="sell-gearbox" className="label">Коробка</label>
            <select id="sell-gearbox" name="gearbox" className="field">
              <option value="">Не вказано</option>
              {['Автомат', 'Механіка', 'Робот', 'Варіатор'].map((v) => <option key={v}>{v}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="sell-description" className="label">Що важливо знати про авто</label>
            <textarea id="sell-description" name="description" rows={4} maxLength={3000} className="field h-auto py-3" placeholder="Що міняли, що потребує уваги, скільки комплектів коліс" />
          </div>
        </div>
      </details>

      <section aria-labelledby="sell-contacts" className="space-y-5">
        <h2 id="sell-contacts" className="text-xl font-bold">Як з вами звʼязатися</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="sell-name" className="label">Імʼя</label>
            <input {...fieldProps('name')} key={`name-${user?.id}`} defaultValue={user?.profile?.firstName || ''} autoComplete="given-name" />
            {error('name')}
          </div>
          <div>
            <label htmlFor="sell-phone" className="label">Телефон</label>
            <input {...fieldProps('phone')} key={`phone-${user?.id}`} defaultValue={user?.phone || ''} type="tel" autoComplete="tel" placeholder="099 123 45 67" />
            {error('phone')}
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="sell-method" className="label">Зручніше</label>
            <select id="sell-method" name="contactMethod" className="field sm:max-w-xs">
              <option value="PHONE">Дзвінок</option>
              <option value="TELEGRAM">Telegram</option>
              <option value="VIBER">Viber</option>
              <option value="WHATSAPP">WhatsApp</option>
            </select>
          </div>
        </div>
      </section>

      <div>
        {serverError && <p role="alert" className="mb-4 rounded-2xl bg-red-50 px-4 py-3 font-medium text-red-800">{serverError}</p>}
        {Object.values(errors).some(Boolean) && <p role="alert" className="mb-4 font-medium text-red-700">Заповніть поля, позначені червоним.</p>}
        <button type="submit" disabled={status === 'sending' || uploading > 0} className="btn-primary w-full sm:w-auto sm:px-10">
          {status === 'sending' && <Loader2 className="h-5 w-5 animate-spin" aria-hidden />}
          {uploading > 0 ? 'Чекаємо на фото…' : status === 'sending' ? 'Надсилаємо…' : 'Надіслати заявку'}
        </button>
        <p className="mt-3 text-sm text-slate-600">Телефон бачить лише менеджер GotCar. На сайті він не публікується.</p>
      </div>
    </form>
  );
}
