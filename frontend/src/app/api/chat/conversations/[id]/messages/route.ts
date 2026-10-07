import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { verifyToken } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const conversationId = params.id;
    const { data: conv } = await supabase
      .from('Conversation')
      .select('*')
      .eq('id', conversationId)
      .maybeSingle();

    if (!conv) {
      return NextResponse.json({ success: false, message: 'Діалог не знайдено.' }, { status: 404 });
    }

    const isAdmin = user.role === 'ADMIN';
    if (!isAdmin && conv.userId !== user.id) {
      return NextResponse.json({ success: false, message: 'Доступ заборонено.' }, { status: 403 });
    }

    // Mark unread messages as read
    if (isAdmin) {
      await supabase
        .from('Message')
        .update({ isRead: true })
        .eq('conversationId', conversationId)
        .neq('senderId', user.id);

      await supabase
        .from('Conversation')
        .update({ unreadAdminCount: 0 })
        .eq('id', conversationId);
    } else {
      await supabase
        .from('Message')
        .update({ isRead: true })
        .eq('conversationId', conversationId)
        .neq('senderId', user.id);

      await supabase
        .from('Conversation')
        .update({ unreadUserCount: 0 })
        .eq('id', conversationId);
    }

    const { data: messages, error } = await supabase
      .from('Message')
      .select('*, sender:User(id, email, role, profile:UserProfile(*))')
      .eq('conversationId', conversationId)
      .order('createdAt', { ascending: true });

    if (error) throw error;

    const formatted = (messages || []).map((m: any) => ({
      ...m,
      sender: m.sender ? {
        ...m.sender,
        profile: Array.isArray(m.sender.profile) ? m.sender.profile[0] : m.sender.profile,
      } : null,
    }));

    return NextResponse.json({ success: true, messages: formatted });
  } catch (error: any) {
    console.error('Error fetching messages:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const conversationId = params.id;
    const { data: conv } = await supabase
      .from('Conversation')
      .select('*')
      .eq('id', conversationId)
      .maybeSingle();

    if (!conv) {
      return NextResponse.json({ success: false, message: 'Діалог не знайдено.' }, { status: 404 });
    }

    const isAdmin = user.role === 'ADMIN';
    if (!isAdmin && conv.userId !== user.id) {
      return NextResponse.json({ success: false, message: 'Доступ заборонено.' }, { status: 403 });
    }

    const body = await req.json();
    const text = String(body.text || body.content || '').trim();
    const attachmentUrl = body.attachmentUrl || null;
    const attachmentType = body.attachmentType || 'NONE';

    if (!text && !attachmentUrl) {
      return NextResponse.json({ success: false, message: 'Повідомлення не може бути порожнім.' }, { status: 400 });
    }

    const messageId = 'msg_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
    const now = new Date().toISOString();

    const { data: message, error: msgError } = await supabase
      .from('Message')
      .insert({
        id: messageId,
        conversationId,
        senderId: user.id,
        text,
        attachmentUrl,
        attachmentType,
        isRead: false,
        createdAt: now,
      })
      .select('*, sender:User(id, email, role, profile:UserProfile(*))')
      .single();

    if (msgError) throw msgError;

    // Update conversation metadata
    const updateData: any = {
      lastMessageText: text || 'Вкладення',
      lastMessageAt: now,
      updatedAt: now,
    };

    if (isAdmin) {
      updateData.unreadUserCount = (conv.unreadUserCount || 0) + 1;
    } else {
      updateData.unreadAdminCount = (conv.unreadAdminCount || 0) + 1;
    }

    await supabase
      .from('Conversation')
      .update(updateData)
      .eq('id', conversationId);

    const formattedMessage = {
      ...message,
      sender: message.sender ? {
        ...message.sender,
        profile: Array.isArray(message.sender.profile) ? message.sender.profile[0] : message.sender.profile,
      } : null,
    };

    return NextResponse.json({ success: true, message: formattedMessage });
  } catch (error: any) {
    console.error('Error sending message:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
