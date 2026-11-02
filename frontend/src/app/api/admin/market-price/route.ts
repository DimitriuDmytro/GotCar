import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { verifyToken } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

interface RiaMark {
  name: string;
  value: number;
}

interface RiaModel {
  name: string;
  value: number;
}

export interface MarketOfferItem {
  id: number | string;
  title: string;
  subtitle?: string;
  priceUsd: number;
  priceUah?: number;
  mileage?: string;
  gearbox?: string;
  fuel?: string;
  city?: string;
  link: string;
  photo?: string;
}

// In-memory cache for AUTO.RIA brands & models so lookups are super fast
let cachedMarks: { data: RiaMark[]; ts: number } | null = null;
const cachedModelsByMark = new Map<number, { data: RiaModel[]; ts: number }>();
const CACHE_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

const RIA_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Accept-Language': 'uk-UA,uk;q=0.9,en-US;q=0.8,en;q=0.7',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,application/json;q=0.8,*/*;q=0.7',
};

function normalizeStr(s: string): string {
  return (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function cleanAlnum(s: string): string {
  return normalizeStr(s).replace(/[^a-z0-9]/g, '');
}

const BRAND_ALIASES: Record<string, string> = {
  vw: 'volkswagen',
  'фольксваген': 'volkswagen',
  'мерседес': 'mercedes-benz',
  'мерседес-бенц': 'mercedes-benz',
  mercedes: 'mercedes-benz',
  'mercedes benz': 'mercedes-benz',
  'бмв': 'bmw',
  'шкода': 'skoda',
  'ленд ровер': 'land rover',
  'range rover': 'land rover',
  'ваз': 'ваз / lada',
  lada: 'ваз / lada',
  'шевроле': 'chevrolet',
  'тойота': 'toyota',
  'ауді': 'audi',
  'лексус': 'lexus',
  'хюндай': 'hyundai',
  'кіа': 'kia',
  'ніссан': 'nissan',
  'форд': 'ford',
  'рено': 'renault',
  'мазда': 'mazda',
  'хонда': 'honda',
  'вольво': 'volvo',
  'тесла': 'tesla',
  'порше': 'porsche',
};

async function getRiaMarks(): Promise<RiaMark[]> {
  if (cachedMarks && Date.now() - cachedMarks.ts < CACHE_TTL_MS) {
    return cachedMarks.data;
  }
  const res = await fetch('https://auto.ria.com/api/categories/1/marks', {
    headers: RIA_HEADERS,
    next: { revalidate: 3600 },
  });
  if (!res.ok) {
    throw new Error('Не вдалося завантажити список марок AUTO.RIA');
  }
  const data = (await res.json()) as RiaMark[];
  cachedMarks = { data, ts: Date.now() };
  return data;
}

async function getRiaModels(markId: number): Promise<RiaModel[]> {
  const cached = cachedModelsByMark.get(markId);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.data;
  }
  const res = await fetch(`https://auto.ria.com/api/categories/1/marks/${markId}/models`, {
    headers: RIA_HEADERS,
    next: { revalidate: 3600 },
  });
  if (!res.ok) {
    throw new Error('Не вдалося завантажити список моделей AUTO.RIA');
  }
  const data = (await res.json()) as RiaModel[];
  cachedModelsByMark.set(markId, { data, ts: Date.now() });
  return data;
}

function resolveBrand(rawBrand: string, marks: RiaMark[]): RiaMark | null {
  let bNorm = normalizeStr(rawBrand);
  if (BRAND_ALIASES[bNorm]) {
    bNorm = BRAND_ALIASES[bNorm];
  }
  const bAlnum = cleanAlnum(bNorm);
  if (!bAlnum) return null;

  // 1. Exact match
  const exact = marks.find(
    (m) => normalizeStr(m.name) === bNorm || cleanAlnum(m.name) === bAlnum
  );
  if (exact) return exact;

  // 2. Prefix match
  const prefix = marks.find(
    (m) => cleanAlnum(m.name).startsWith(bAlnum) || bAlnum.startsWith(cleanAlnum(m.name))
  );
  return prefix || null;
}

function resolveModel(rawBrandName: string, rawModel: string, modelsList: RiaModel[]): RiaModel | null {
  const mStr = (rawModel || '').trim();
  if (!mStr) return null;

  // Remove parenthetical tags e.g. "320(e90)" -> "320", "Passat (B8)" -> "Passat"
  const mNoParen = mStr.replace(/\(.*?\)/g, '').trim();
  // Remove trailing Roman numerals e.g. "Octavia II" -> "Octavia"
  const mNoRoman = mNoParen.replace(/\s+(I|II|III|IV|V|VI|VII|VIII|IX|X)$/i, '').trim();
  // Remove common generation suffixes e.g. "Passat B8" -> "Passat", "Octavia A7" -> "Octavia", "Camry XV70" -> "Camry"
  const mNoGen = mNoRoman.replace(/\s+(B[5-9]|A[4-8]|XV\d{2}|E\d{2}|F\d{2}|G\d{2}|W\d{3}|C[5-8])$/i, '').trim();

  const candidates: string[] = [mStr, mNoParen, mNoRoman, mNoGen];
  const brandClean = cleanAlnum(rawBrandName);

  if (brandClean === 'bmw') {
    // e.g. 528xi, 520d, 320, 328i, 740li -> 5 Series, 3 Series, 7 Series
    const seriesMatch = mNoParen.match(/^([1-8])\d{2}/);
    if (seriesMatch) {
      candidates.push(`${seriesMatch[1]} Series`);
    }
    const xMatch = mNoParen.match(/^(x[1-7])\b/i);
    if (xMatch) {
      candidates.push(xMatch[1].toUpperCase());
    }
    // BMW chassis codes
    const bmwChassis: Record<string, string> = {
      e46: '3 Series', e90: '3 Series', e91: '3 Series', e92: '3 Series', f30: '3 Series', g20: '3 Series',
      e39: '5 Series', e60: '5 Series', f10: '5 Series', f11: '5 Series', g30: '5 Series', g60: '5 Series',
      e38: '7 Series', e65: '7 Series', f01: '7 Series', g11: '7 Series', g12: '7 Series',
      e53: 'X5', e70: 'X5', f15: 'X5', g05: 'X5',
      e71: 'X6', f16: 'X6', g06: 'X6',
      e83: 'X3', f25: 'X3', g01: 'X3',
    };
    const cKey = cleanAlnum(mNoParen);
    if (bmwChassis[cKey]) candidates.push(bmwChassis[cKey]);
  } else if (brandClean.includes('mercedes')) {
    const classMatch = mNoParen.match(
      /^(A|B|C|E|S|G|V|CLA|CLS|GLA|GLB|GLC|GLE|GLS|GLK|GL|ML|SL|SLK|SLC|CLK|CL)[\s-]*\d*/i
    );
    if (classMatch) {
      const cls = classMatch[1].toUpperCase();
      candidates.push(`${cls}-Class`, cls);
      if (cls === 'ML') candidates.push('M-Class');
    }
    const mbChassis: Record<string, string> = {
      w203: 'C-Class', w204: 'C-Class', w205: 'C-Class', w206: 'C-Class',
      w210: 'E-Class', w211: 'E-Class', w212: 'E-Class', w213: 'E-Class', w214: 'E-Class',
      w220: 'S-Class', w221: 'S-Class', w222: 'S-Class', w223: 'S-Class',
      w163: 'M-Class', w164: 'M-Class', w166: 'GLE-Class', w167: 'GLE-Class',
    };
    const cKey = cleanAlnum(mNoParen);
    if (mbChassis[cKey]) candidates.push(mbChassis[cKey]);
  } else if (brandClean === 'lexus') {
    const lexMatch = mNoParen.match(/^(UX|NX|RX|GX|LX|ES|IS|LS|GS|CT|LC|RC|RZ|TX|LM)\b/i);
    if (lexMatch) {
      candidates.push(lexMatch[1].toUpperCase());
    }
  }

  const firstWord = mNoGen.split(/[\s-]+/)[0];
  if (firstWord && firstWord.length >= 2) {
    candidates.push(firstWord);
  }

  for (const cand of candidates) {
    const cNorm = normalizeStr(cand);
    const cAlnum = cleanAlnum(cand);
    if (!cAlnum) continue;
    const exact = modelsList.find(
      (m) => normalizeStr(m.name) === cNorm || cleanAlnum(m.name) === cAlnum
    );
    if (exact) return exact;
  }

  for (const cand of candidates) {
    const cAlnum = cleanAlnum(cand);
    if (!cAlnum) continue;
    const partial = modelsList.find(
      (m) => cleanAlnum(m.name).startsWith(cAlnum) || cAlnum.startsWith(cleanAlnum(m.name))
    );
    if (partial) return partial;
  }

  return null;
}

async function fetchRiaOffers(
  markId: number,
  modelId: number,
  yearFrom: number,
  yearTo: number
): Promise<{ offers: MarketOfferItem[]; searchUrl: string }> {
  const searchUrl = `https://auto.ria.com/uk/search/?indexName=auto&brand.id[0]=${markId}&model.id[0]=${modelId}&year[0].gte=${yearFrom}&year[0].lte=${yearTo}&size=100&custom.not=1`;
  const res = await fetch(searchUrl, {
    headers: RIA_HEADERS,
    cache: 'no-store',
  });
  if (!res.ok) {
    return { offers: [], searchUrl };
  }
  const html = await res.text();
  const byId = new Map<number | string, MarketOfferItem>();

  const piniaMatch = html.match(/window\.__PINIA__\s*=\s*(\{[\s\S]*?\});\s*<\/script>/);
  if (piniaMatch) {
    try {
      const pinia = JSON.parse(piniaMatch[1]);
      const walk = (obj: any) => {
        if (!obj || typeof obj !== 'object') return;
        if (obj.advertisementCard && obj.advertisementCard.data) {
          const d = obj.advertisementCard.data;
          const usd = Number(d.price?.USD);
          if (d.id && usd && usd >= 500) {
            const titleStr = String(d.title?.content || '').trim();
            const descStr = String(d.description?.content || '').toLowerCase();
            // Skip explicitly destroyed / non-running salvage wrecks
            const isDestroyed =
              descStr.includes('після прильоту') ||
              descStr.includes('під розборку') ||
              descStr.includes('на розборку') ||
              descStr.includes('по запчастинах');

            // Extract year from title if present
            const yearMatch = titleStr.match(/\b(19\d{2}|20\d{2})\b/);
            const cardYear = yearMatch ? Number(yearMatch[1]) : yearFrom;

            if (!isDestroyed && cardYear >= yearFrom && cardYear <= yearTo) {
              const basic: string[] = Array.isArray(d.basicInfo)
                ? d.basicInfo.map((b: any) => String(b?.content || '').trim()).filter(Boolean)
                : [];
              byId.set(d.id, {
                id: d.id,
                title: titleStr || 'Авто на AUTO.RIA',
                subtitle: d.subtitle ? String(d.subtitle) : undefined,
                priceUsd: usd,
                priceUah: d.price?.UAH ? Number(d.price.UAH) : undefined,
                mileage: basic[0] || undefined,
                gearbox: basic[1] || undefined,
                fuel: basic[2] || undefined,
                city: basic[3] || undefined,
                link: d.link || `https://auto.ria.com/uk/auto___${d.id}.html`,
                photo: d.photos?.[0]?.formats?.small || d.photos?.[0]?.src || undefined,
              });
            }
          }
          return;
        }
        for (const k of Object.keys(obj)) {
          walk(obj[k]);
        }
      };
      walk(pinia);
    } catch {
      // Fallback to regex below if Pinia parse fails
    }
  }

  // Regex fallback if Pinia structure wasn't parsed
  if (byId.size === 0) {
    const regexMatches = Array.from(
      html.matchAll(
        /"id":(\d+)[\s\S]{0,600}?"title":\{"content":"([^"]+)"\}[\s\S]{0,600}?"price":\{"UAH":(\d+),"USD":(\d+)\}/g
      )
    );
    for (const m of regexMatches) {
      const id = Number(m[1]);
      const title = m[2];
      const uah = Number(m[3]);
      const usd = Number(m[4]);
      const yearMatch = title.match(/\b(19\d{2}|20\d{2})\b/);
      const cardYear = yearMatch ? Number(yearMatch[1]) : yearFrom;
      if (usd >= 500 && cardYear >= yearFrom && cardYear <= yearTo) {
        byId.set(id, {
          id,
          title,
          priceUsd: usd,
          priceUah: uah,
          link: `https://auto.ria.com/uk/auto___${id}.html`,
        });
      }
    }
  }

  return { offers: Array.from(byId.values()), searchUrl };
}

function getQuantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return Math.round(sorted[base] + rest * (sorted[base + 1] - sorted[base]));
  }
  return Math.round(sorted[base]);
}

function computeStats(offers: MarketOfferItem[], targetPriceUsd?: number) {
  if (offers.length === 0) return null;

  const sortedByPrice = [...offers].sort((a, b) => a.priceUsd - b.priceUsd);
  const rawPrices = sortedByPrice.map((o) => o.priceUsd);

  // Trim extreme statistical outliers using IQR when we have at least 6 cars
  let cleanOffers = sortedByPrice;
  if (rawPrices.length >= 6) {
    const q1Raw = getQuantile(rawPrices, 0.25);
    const medianRaw = getQuantile(rawPrices, 0.5);
    const q3Raw = getQuantile(rawPrices, 0.75);
    const iqr = Math.max(q3Raw - q1Raw, medianRaw * 0.12);
    const lowerFence = Math.max(q1Raw - 1.5 * iqr, medianRaw * 0.45);
    const upperFence = q3Raw + 2.0 * iqr;
    const filtered = sortedByPrice.filter(
      (o) => o.priceUsd >= lowerFence && o.priceUsd <= upperFence
    );
    if (filtered.length >= 4) {
      cleanOffers = filtered;
    }
  }

  const prices = cleanOffers.map((o) => o.priceUsd);
  const count = prices.length;
  const minPrice = prices[0];
  const maxPrice = prices[count - 1];
  const lowThreshold = getQuantile(prices, 0.25); // 25th percentile ("Низ ринку")
  const medianPrice = getQuantile(prices, 0.5);   // 50th percentile ("Медіана")
  const highThreshold = getQuantile(prices, 0.75); // 75th percentile ("Вище ринку")
  const avgPrice = Math.round(prices.reduce((acc, p) => acc + p, 0) / count);

  let verdict: 'LOW' | 'AVERAGE' | 'HIGH' | null = null;
  let verdictLabel = '';
  let verdictDescription = '';
  let diffFromAvgUsd = 0;
  let diffFromAvgPercent = 0;
  let diffFromMedianUsd = 0;
  let positionPercent = 50;

  if (targetPriceUsd && targetPriceUsd > 0) {
    diffFromAvgUsd = Math.round(targetPriceUsd - avgPrice);
    diffFromAvgPercent = avgPrice > 0 ? Math.round(((targetPriceUsd - avgPrice) / avgPrice) * 100) : 0;
    diffFromMedianUsd = Math.round(targetPriceUsd - medianPrice);

    if (maxPrice > minPrice) {
      positionPercent = Math.max(
        2,
        Math.min(98, Math.round(((targetPriceUsd - minPrice) / (maxPrice - minPrice)) * 100))
      );
    }

    if (targetPriceUsd <= lowThreshold) {
      verdict = 'LOW';
      verdictLabel = 'Низ ринку';
      verdictDescription =
        'Ціна нижча за 75% пропозицій на AUTO.RIA. Дуже вигідна пропозиція для швидкого продажу.';
    } else if (targetPriceUsd <= highThreshold) {
      verdict = 'AVERAGE';
      verdictLabel = 'Середня ціна (В ринку)';
      verdictDescription =
        'Ціна знаходиться в межах ринкового діапазону AUTO.RIA (між 25% та 75% усіх пропозицій).';
    } else {
      verdict = 'HIGH';
      verdictLabel = 'Вище ринку';
      verdictDescription =
        'Ціна вища за 75% аналогічних авто на AUTO.RIA. Рекомендується підкреслити ідеальний стан або комплектацію.';
    }
  }

  return {
    count,
    minPrice,
    lowThreshold,
    avgPrice,
    medianPrice,
    highThreshold,
    maxPrice,
    verdict,
    verdictLabel,
    verdictDescription,
    diffFromAvgUsd,
    diffFromAvgPercent,
    diffFromMedianUsd,
    positionPercent,
    sampleOffers: cleanOffers.slice(0, 12),
  };
}

export async function GET(req: NextRequest) {
  try {
    // 1. Strict ADMIN authorization check
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { success: false, message: 'Не авторизовано. Функція доступна лише для адміністраторів.' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json(
        { success: false, message: 'Сесія недійсна.' },
        { status: 401 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data: user, error: userError } = await supabase
      .from('User')
      .select('role')
      .eq('id', decoded.id)
      .maybeSingle();

    if (userError || !user || user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, message: 'Доступ заборонено (тільки для адміністраторів GotCar).' },
        { status: 403 }
      );
    }

    // 2. Parse query parameters
    const { searchParams } = new URL(req.url);
    const rawBrand = (searchParams.get('brand') || '').trim();
    const rawModel = (searchParams.get('model') || '').trim();
    const rawYear = Number(searchParams.get('year')) || new Date().getFullYear();
    const rawPriceUsd = Number(searchParams.get('priceUsd')) || 0;
    const rawFuelType = (searchParams.get('fuelType') || '').trim();

    if (!rawBrand || !rawModel) {
      return NextResponse.json(
        { success: false, message: 'Вкажіть марку та модель автомобіля для аналізу цін AUTO.RIA.' },
        { status: 400 }
      );
    }

    // 3. Resolve AUTO.RIA brand & model IDs
    const marks = await getRiaMarks();
    const matchedMark = resolveBrand(rawBrand, marks);
    if (!matchedMark) {
      return NextResponse.json(
        {
          success: false,
          message: `Марку «${rawBrand}» не знайдено в каталозі AUTO.RIA.`,
        },
        { status: 404 }
      );
    }

    const models = await getRiaModels(matchedMark.value);
    const matchedModel = resolveModel(matchedMark.name, rawModel, models);
    if (!matchedModel) {
      return NextResponse.json(
        {
          success: false,
          message: `Модель «${rawModel}» (${matchedMark.name}) не знайдено в каталозі AUTO.RIA.`,
        },
        { status: 404 }
      );
    }

    // 4. Fetch live offers from AUTO.RIA (exact year first, widen to ±1 or ±2 years if too few offers)
    let yearFrom = rawYear;
    let yearTo = rawYear;
    let { offers, searchUrl } = await fetchRiaOffers(
      matchedMark.value,
      matchedModel.value,
      yearFrom,
      yearTo
    );

    if (offers.length < 5) {
      yearFrom = rawYear - 1;
      yearTo = rawYear + 1;
      const expanded1 = await fetchRiaOffers(
        matchedMark.value,
        matchedModel.value,
        yearFrom,
        yearTo
      );
      if (expanded1.offers.length > offers.length) {
        offers = expanded1.offers;
        searchUrl = expanded1.searchUrl;
      }
    }

    if (offers.length < 3) {
      yearFrom = rawYear - 2;
      yearTo = rawYear + 2;
      const expanded2 = await fetchRiaOffers(
        matchedMark.value,
        matchedModel.value,
        yearFrom,
        yearTo
      );
      if (expanded2.offers.length > offers.length) {
        offers = expanded2.offers;
        searchUrl = expanded2.searchUrl;
      }
    }

    if (offers.length === 0) {
      return NextResponse.json({
        success: false,
        message: `На AUTO.RIA зараз немає активних оголошень для ${matchedMark.name} ${matchedModel.name} (${rawYear - 2}–${rawYear + 2} рр.).`,
        riaSearchUrl: searchUrl,
      });
    }

    // 5. Calculate overall stats and optional fuel-filtered stats
    const overallStats = computeStats(offers, rawPriceUsd);

    let fuelStats = null;
    if (rawFuelType) {
      const fNorm = rawFuelType.toLowerCase();
      let fuelKeyword = '';
      if (fNorm.includes('дизель') || fNorm.includes('diesel')) fuelKeyword = 'дизель';
      else if (fNorm.includes('електро') || fNorm.includes('electro') || fNorm.includes('electric'))
        fuelKeyword = 'електро';
      else if (fNorm.includes('гібрид') || fNorm.includes('hybrid')) fuelKeyword = 'гібрид';
      else if (fNorm.includes('газ')) fuelKeyword = 'газ';
      else if (fNorm.includes('бензин') || fNorm.includes('petrol') || fNorm.includes('gasoline'))
        fuelKeyword = 'бензин';

      if (fuelKeyword) {
        const fuelOffers = offers.filter((o) =>
          (o.fuel || '').toLowerCase().includes(fuelKeyword)
        );
        if (fuelOffers.length >= 3) {
          fuelStats = {
            fuelLabel: rawFuelType,
            ...computeStats(fuelOffers, rawPriceUsd),
          };
        }
      }
    }

    return NextResponse.json({
      success: true,
      resolved: {
        brandName: matchedMark.name,
        brandId: matchedMark.value,
        modelName: matchedModel.name,
        modelId: matchedModel.value,
        yearRange: yearFrom === yearTo ? `${yearFrom}` : `${yearFrom}–${yearTo}`,
        exactYearRequested: rawYear,
        targetPriceUsd: rawPriceUsd || null,
      },
      riaSearchUrl: searchUrl,
      stats: overallStats,
      fuelStats,
    });
  } catch (err: any) {
    console.error('Market price analysis error:', err);
    return NextResponse.json(
      {
        success: false,
        message: err?.message || 'Помилка під час аналізу ринкових цін AUTO.RIA.',
      },
      { status: 500 }
    );
  }
}
