import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { signToken } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const data = await req.json();
    const cleanEmail = data.email?.trim().toLowerCase();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json({ success: false, message: 'Вкажіть коректну адресу електронної пошти.' }, { status: 400 });
    }

    if (!data.password || data.password.length < 6) {
      return NextResponse.json({ success: false, message: 'Пароль повинен містити щонайменше 6 символів.' }, { status: 400 });
    }

    if (!data.firstName || data.firstName.trim().length < 2) {
      return NextResponse.json({ success: false, message: "Будь ласка, вкажіть ваше ім'я (мінімум 2 символи)." }, { status: 400 });
    }

    if (!data.lastName || data.lastName.trim().length < 2) {
      return NextResponse.json({ success: false, message: 'Будь ласка, вкажіть ваше прізвище (мінімум 2 символи).' }, { status: 400 });
    }

    const cleanPhone = data.phone?.trim() || null;
    const supabase = getSupabaseAdmin();

    // Check existing email
    const { data: existingUser } = await supabase
      .from('User')
      .select('id')
      .eq('email', cleanEmail)
      .maybeSingle();

    if (existingUser) {
      return NextResponse.json({ success: false, message: 'Користувач із цією електронною адресою вже зареєстрований.' }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const userId = 'usr_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);

    const isAdminAccount = cleanEmail === 'admin@gotcar.com.ua';
    const role = isAdminAccount ? 'ADMIN' : 'USER';

    const now = new Date().toISOString();
    const { data: newUser, error: userError } = await supabase
      .from('User')
      .insert({
        id: userId,
        email: cleanEmail,
        passwordHash,
        phone: cleanPhone,
        role,
        status: 'ACTIVE',
        updatedAt: now,
      })
      .select()
      .single();

    if (userError) throw userError;

    if (isAdminAccount) {
      await supabase
        .from('User')
        .update({ role: 'USER' })
        .neq('email', 'admin@gotcar.com.ua');
    }


    // Create user profile
    const profileId = 'prof_' + Math.random().toString(36).substring(2, 10);
    await supabase.from('UserProfile').insert({
      id: profileId,
      userId,
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      city: data.city?.trim() || null,
      updatedAt: now,
    });

    const token = signToken({ id: userId, email: cleanEmail, role: 'USER' });

    const userObj = {
      id: userId,
      email: cleanEmail,
      phone: cleanPhone,
      role: 'USER',
      profile: {
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        city: data.city?.trim() || null,
      },
    };

    return NextResponse.json({ success: true, token, user: userObj });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message || 'Помилка реєстрації.' }, { status: 500 });
  }
}
