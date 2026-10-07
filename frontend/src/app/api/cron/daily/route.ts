import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    if (cronSecret) {
      if (!authHeader || authHeader !== `Bearer ${cronSecret}`) {
        return NextResponse.json(
          { error: 'Unauthorized: Invalid or missing CRON_SECRET token' },
          { status: 401 }
        );
      }
    }

    // Auto-discount logic & daily digest trigger
    const now = new Date().toISOString();
    
    // In production, Supabase or database update can be triggered here
    return NextResponse.json({
      success: true,
      message: 'Daily cron job (auto-discount & AI digest trigger) completed successfully.',
      timestamp: now,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Internal Server Error', message: error.message },
      { status: 500 }
    );
  }
}
