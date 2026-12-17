import { NextRequest, NextResponse } from 'next/server';
import { getAllCars } from '@/lib/cars';
import { facetsFor, filterCars, parseFilters } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

/**
 * Легкі дані каталогу: пошук у шапці (`search`), свіжі ціни для обраного й порівняння (`ids`)
 * та лічильники для вікна фільтрів на телефоні (`facets=1` разом з умовами каталогу).
 */
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const ids = (params.get('ids') || '').split(',').filter(Boolean).slice(0, 100);
  const search = (params.get('search') || '').trim().slice(0, 100);

  try {
    const all = await getAllCars();

    if (params.get('facets')) {
      const filters = parseFilters(Object.fromEntries(params));
      return NextResponse.json({
        success: true,
        count: filterCars(all, filters).length,
        facets: facetsFor(all, filters),
      });
    }

    const cars = ids.length
      ? all.filter((car) => ids.includes(car.id))
      : search
        ? filterCars(all, { search }).slice(0, 6)
        : [];
    return NextResponse.json(
      { success: true, cars },
      { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' } }
    );
  } catch {
    return NextResponse.json(
      { success: false, message: 'Не вдалося завантажити авто. Спробуйте ще раз.' },
      { status: 503 }
    );
  }
}