import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { verifyToken } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

export async function PUT(req: NextRequest) {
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

    const body = await req.json();
    const supabase = getSupabaseAdmin();
    const now = new Date().toISOString();

    // Update User phone if provided
    if (body.phone) {
      await supabase
        .from('User')
        .update({ phone: String(body.phone).trim(), updatedAt: now })
        .eq('id', decoded.id);
    }

    // Upsert UserProfile
    const { data: existingProfile } = await supabase
      .from('UserProfile')
      .select('id')
      .eq('userId', decoded.id)
      .maybeSingle();

    const profileData: any = {
      firstName: body.firstName ? String(body.firstName).trim() : undefined,
      lastName: body.lastName ? String(body.lastName).trim() : undefined,
      city: body.city ? String(body.city).trim() : undefined,
      updatedAt: now,
    };

    if (existingProfile) {
      await supabase
        .from('UserProfile')
        .update(profileData)
        .eq('id', existingProfile.id);
    } else {
      await supabase
        .from('UserProfile')
        .insert({
          id: 'prof_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36),
          userId: decoded.id,
          ...profileData,
        });
    }

    // Return updated user
    const { data: updatedUser } = await supabase
      .from('User')
      .select('*, profile:UserProfile(*)')
      .eq('id', decoded.id)
      .single();

    const formatted = {
      id: updatedUser.id,
      email: updatedUser.email,
      phone: updatedUser.phone,
      role: updatedUser.role,
      profile: Array.isArray(updatedUser.profile) ? updatedUser.profile[0] : updatedUser.profile,
    };

    return NextResponse.json({ success: true, user: formatted });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
