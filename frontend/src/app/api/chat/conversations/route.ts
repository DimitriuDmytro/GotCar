import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { verifyToken } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ success: false, message: 'Не авторизовано.' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json({ success: false, message: 'Сесія недійсна.' }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();
    const { data: user } = await supabase
      .from('User')
      .select('id, role')
      .eq('id', decoded.id)
      .maybeSingle();

    if (!user) {
      return NextResponse.json({ success: false, message: 'Користувача не знайдено.' }, { status: 404 });
    }

    const isAdmin = user.role === 'ADMIN';

    let query = supabase
      .from('Conversation')
      .select('*, user:User(id, email, phone, profile:UserProfile(*)), listing:Listing(id, title, priceUsd, photos:ListingPhoto(*))');

    if (!isAdmin) {
      query = query.eq('userId', user.id);
    }

    const { data: conversations, error } = await query.order('lastMessageAt', { ascending: false });

    if (error) throw error;

    const formatted = (conversations || []).map((c: any) => ({
      ...c,
      user: c.user ? {
        ...c.user,
        profile: Array.isArray(c.user.profile) ? c.user.profile[0] : c.user.profile,
      } : null,
      listing: c.listing ? {
        ...c.listing,
        photos: Array.isArray(c.listing.photos) ? c.listing.photos.slice(0, 1) : [],
      } : null,
    }));

    return NextResponse.json({ success: true, conversations: formatted });
  } catch (error: any) {
    console.error('Error fetching conversations:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ success: false, message: 'Не авторизовано.' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json({ success: false, message: 'Сесія недійсна.' }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();
    const { data: user } = await supabase
      .from('User')
      .select('id, role')
      .eq('id', decoded.id)
      .maybeSingle();

    if (!user) {
      return NextResponse.json({ success: false, message: 'Користувача не знайдено.' }, { status: 404 });
    }

    const body = await req.json();
    const { listingId, subject, targetUserId } = body;
    const effectiveUserId = (user.role === 'ADMIN' && targetUserId) ? targetUserId : user.id;

    // Check if conversation already exists
    let existingQuery = supabase
      .from('Conversation')
      .select('*, user:User(id, email, phone, profile:UserProfile(*)), listing:Listing(id, title, priceUsd, photos:ListingPhoto(*))')
      .eq('userId', effectiveUserId);

    if (listingId) {
      existingQuery = existingQuery.eq('listingId', listingId);
    } else {
      existingQuery = existingQuery.is('listingId', null);
    }

    const { data: existingList } = await existingQuery.limit(1);
    const existing = existingList && existingList.length > 0 ? existingList[0] : null;

    if (existing) {
      const formatted = {
        ...existing,
        user: existing.user ? {
          ...existing.user,
          profile: Array.isArray(existing.user.profile) ? existing.user.profile[0] : existing.user.profile,
        } : null,
        listing: existing.listing ? {
          ...existing.listing,
          photos: Array.isArray(existing.listing.photos) ? existing.listing.photos.slice(0, 1) : [],
        } : null,
      };
      return NextResponse.json({ success: true, conversation: formatted });
    }

    const id = 'conv_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
    const now = new Date().toISOString();

    const insertData = {
      id,
      userId: effectiveUserId,
      listingId: listingId || null,
      subject: subject || (listingId ? 'Запит щодо автомобіля' : 'Загальне звернення до підтримки GotCar'),
      unreadUserCount: 0,
      unreadAdminCount: 0,
      lastMessageText: null,
      lastMessageAt: now,
      createdAt: now,
      updatedAt: now,
    };

    const { data: created, error } = await supabase
      .from('Conversation')
      .insert(insertData)
      .select('*, user:User(id, email, phone, profile:UserProfile(*)), listing:Listing(id, title, priceUsd, photos:ListingPhoto(*))')
      .single();

    if (error) throw error;

    const formatted = {
      ...created,
      user: created.user ? {
        ...created.user,
        profile: Array.isArray(created.user.profile) ? created.user.profile[0] : created.user.profile,
      } : null,
      listing: created.listing ? {
        ...created.listing,
        photos: Array.isArray(created.listing.photos) ? created.listing.photos.slice(0, 1) : [],
      } : null,
    };

    return NextResponse.json({ success: true, conversation: formatted });
  } catch (error: any) {
    console.error('Error creating conversation:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
