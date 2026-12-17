import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dayNamesUk = ['Нд', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  const dayNamesFullUk = ['Неділя', 'Понеділок', 'Вівторок', 'Середа', 'Четвер', 'Пʼятниця', 'Субота'];

  const days = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(now.getFullYear(), now.getMonth(), day);
    const dow = d.getDay();
    days.push({
      day,
      date: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      dayOfWeek: dayNamesUk[dow],
      dayOfWeekFull: dayNamesFullUk[dow],
      isWeekend: dow === 0 || dow === 6,
      views: 0,
      sales: 0,
      submissions: 0,
      likes: 0,
      messages: 0,
    });
  }

  return NextResponse.json({
    success: true,
    analytics: {
      days,
    },
  });
}
