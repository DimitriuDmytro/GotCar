import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Щоденне завдання (автознижки, дайджест) ще не реалізоване. Маршрут лишається, бо на нього
 * посилається розклад у vercel.json, і чесно повідомляє, що нічого не зробив.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.json({ success: true, implemented: false });
}
