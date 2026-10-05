'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Send,
  MessageSquare,
  Car,
  Check,
  CheckCheck,
  User,
  ShieldCheck,
  Paperclip,
} from 'lucide-react';
import { api } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { useAuth } from '@/context/AuthContext';
import { formatVehicleTitle } from '@/components/common/VehicleTitle';

function MessagesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlConvId = searchParams.get('convId');
  const { user, openAuthModal, isAdmin } = useAuth();

  useEffect(() => {
    if (isAdmin) {
      router.replace('/admin/messages');
    }
  }, [isAdmin, router]);

  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConv, setActiveConv] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isTyping, setIsTyping] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<any>(null);

  // Load conversations
  useEffect(() => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    async function loadConversations() {
      try {
        const res = await api.getConversations();
        if (res.success && res.conversations) {
          setConversations(res.conversations);

          // Select conversation from URL or first conversation
          if (urlConvId) {
            const found = res.conversations.find((c: any) => c.id === urlConvId);
            if (found) setActiveConv(found);
            else if (res.conversations.length > 0) setActiveConv(res.conversations[0]);
          } else if (res.conversations.length > 0) {
            setActiveConv(res.conversations[0]);
          }
        }
      } catch (err) {
        console.error('Error loading conversations:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadConversations();
  }, [user, urlConvId]);

  // Load messages when activeConv changes
  useEffect(() => {
    if (!activeConv) return;

    async function loadMessages() {
      try {
        const res = await api.getMessages(activeConv.id);
        if (res.success && res.messages) {
          setMessages(res.messages);
        }
      } catch (err) {
        console.error('Error loading messages:', err);
      }
    }
    loadMessages();

    // Socket Setup
    const token = localStorage.getItem('godcar_token') || undefined;
    const socket = getSocket(token);
    socketRef.current = socket;

    socket.emit('conversation:join', activeConv.id);

    const handleReceive = (msg: any) => {
      if (msg.conversationId === activeConv.id) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
      }
    };

    const handleTypingStart = (data: any) => {
      if (data.conversationId === activeConv.id && data.userId !== user?.id) {
        setIsTyping(true);
      }
    };

    const handleTypingStop = (data: any) => {
      if (data.conversationId === activeConv.id) {
        setIsTyping(false);
      }
    };

    socket.on('message:receive', handleReceive);
    socket.on('typing:start', handleTypingStart);
    socket.on('typing:stop', handleTypingStop);

    return () => {
      socket.emit('conversation:leave', activeConv.id);
      socket.off('message:receive', handleReceive);
      socket.off('typing:start', handleTypingStart);
      socket.off('typing:stop', handleTypingStop);
    };
  }, [activeConv, user]);

  // Scroll to bottom on message updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !activeConv) return;

    const textToSend = inputText.trim();
    setInputText('');

    if (socketRef.current) {
      socketRef.current.emit('message:send', {
        conversationId: activeConv.id,
        text: textToSend,
      });
      socketRef.current.emit('typing:stop', { conversationId: activeConv.id });
    } else {
      // Fallback to REST
      try {
        const res = await api.sendMessage(activeConv.id, { text: textToSend });
        if (res.success && res.message) {
          setMessages((prev) => {
            if (prev.some((m) => m.id === res.message.id)) return prev;
            return [...prev, res.message];
          });
        }
      } catch (err) {
        console.error('Send error:', err);
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputText(e.target.value);
    if (socketRef.current && activeConv) {
      socketRef.current.emit('typing:start', { conversationId: activeConv.id });
      setTimeout(() => {
        socketRef.current?.emit('typing:stop', { conversationId: activeConv.id });
      }, 2000);
    }
  };

  if (!user && !isLoading) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-[#151E2E] rounded-3xl text-center space-y-4 shadow-2xl border border-white/10 text-white">
        <div className="w-16 h-16 rounded-2xl bg-[#246BFD]/20 text-[#246BFD] flex items-center justify-center mx-auto border border-[#246BFD]/30">
          <MessageSquare className="w-8 h-8" />
        </div>
        <h1 className="text-xl font-bold text-white">Чат з командою GodCar</h1>
        <p className="text-xs text-[#8491A5]">
          Увійдіть або зареєструйтесь, щоб писати повідомлення менеджеру та отримувати оперативні відповіді.
        </p>
        <button
          onClick={openAuthModal}
          className="w-full py-3 bg-[#246BFD] hover:bg-[#1D58D8] text-white rounded-xl text-xs font-bold shadow-md shadow-[#246BFD]/30 transition-all"
        >
          Увійти до акаунта
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-28 sm:py-8">
      <div className="bg-[#151E2E] rounded-3xl border border-white/10 shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-3 h-[680px]">
        {/* LEFT: Conversations List */}
        <div className="border-r border-white/10 flex flex-col bg-[#0D1522]">
          <div className="p-4 border-b border-white/10 bg-[#121927]">
            <h2 className="font-extrabold text-base text-white flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#246BFD]" />
              <span>Повідомлення</span>
            </h2>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-white/5">
            {conversations.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#8491A5]">
                Немає активних діалогів. Натисніть «Написати в чаті» на сторінці будь-якого авто.
              </div>
            ) : (
              conversations.map((conv) => {
                const isSelected = activeConv?.id === conv.id;
                return (
                  <button
                    key={conv.id}
                    onClick={() => setActiveConv(conv)}
                    className={`w-full text-left p-4 transition-all flex items-start gap-3 ${
                      isSelected ? 'bg-[#182337] border-l-4 border-l-[#246BFD]' : 'hover:bg-[#121B2A]'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#246BFD]/20 text-[#246BFD] flex items-center justify-center shrink-0 font-bold text-xs border border-[#246BFD]/30">
                      {conv.user ? conv.user.email[0].toUpperCase() : 'G'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-white truncate">
                          {conv.subject || 'Підтримка GodCar'}
                        </span>
                        <span className="text-[10px] text-[#8491A5]">
                          {new Date(conv.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-xs text-[#8491A5] truncate mt-0.5">
                        {conv.lastMessageText || 'Немає повідомлень'}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT: Active Chat Window */}
        <div className="md:col-span-2 flex flex-col bg-[#151E2E] h-full">
          {activeConv ? (
            <>
              {/* Chat Header with attached listing card */}
              <div className="p-4 px-6 border-b border-white/10 flex items-center justify-between bg-[#121927]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#246BFD] text-white flex items-center justify-center font-bold text-sm shadow-md shadow-[#246BFD]/25">
                    G
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm text-white">
                      Підтримка клієнтів GodCar
                    </h3>
                    <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Онлайн
                    </span>
                  </div>
                </div>

                {activeConv.listing && (
                  <Link
                    href={`/cars/${activeConv.listing.id}`}
                    className="flex items-center gap-2 p-2 rounded-xl bg-[#080D18] border border-white/10 hover:border-[#246BFD] transition-colors text-xs font-bold text-white"
                  >
                    <Car className="w-3.5 h-3.5 text-[#246BFD]" />
                    <span className="line-clamp-1 max-w-44">{formatVehicleTitle(activeConv.listing)}</span>
                    <span className="text-[#246BFD]">${activeConv.listing.priceUsd?.toLocaleString()}</span>
                  </Link>
                )}
              </div>

              {/* Messages Thread */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-[#0B111D]">
                {messages.map((m) => {
                  const isMine = m.senderId === user?.id;
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div className="flex items-center gap-1.5 text-[10px] text-[#8491A5] mb-1 px-1">
                        {isMine ? (
                          <span className="font-bold text-white">Ви</span>
                        ) : (
                          <span className="font-bold text-sky-400 flex items-center gap-1">
                            <ShieldCheck className="w-3 h-3 text-[#246BFD]" />
                            <span>Менеджер GodCar</span>
                          </span>
                        )}
                        <span>•</span>
                        <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>

                      <div
                        className={`max-w-md p-3.5 rounded-2xl text-xs sm:text-sm font-medium leading-relaxed ${
                          isMine
                            ? 'bg-[#246BFD] text-white rounded-tr-none shadow-md shadow-[#246BFD]/20'
                            : 'bg-[#151E2E] text-white rounded-tl-none border border-white/10'
                        }`}
                      >
                        {m.text}
                      </div>
                    </div>
                  );
                })}

                {isTyping && (
                  <div className="text-xs text-[#8491A5] italic flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#246BFD] animate-ping" />
                    <span>Співрозмовник друкує...</span>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input Bar */}
              <form onSubmit={handleSendMessage} className="p-4 border-t border-white/10 bg-[#121927] flex items-center gap-2">
                <input
                  type="text"
                  value={inputText}
                  onChange={handleInputChange}
                  placeholder="Введіть повідомлення..."
                  className="flex-1 bg-[#080D18] border border-white/10 rounded-2xl px-4 py-3 text-xs sm:text-sm text-white focus:outline-none focus:border-[#246BFD]"
                />
                <button
                  type="submit"
                  disabled={!inputText.trim()}
                  className="p-3 bg-[#246BFD] hover:bg-[#1D58D8] text-white rounded-2xl transition-all shadow-md shadow-[#246BFD]/25 disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-[#8491A5] p-8 space-y-2 bg-[#151E2E]">
              <MessageSquare className="w-10 h-10 text-[#8491A5]/40" />
              <p className="text-sm font-medium">Оберіть діалог для початку спілкування</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm font-semibold">Завантаження повідомлень...</div>}>
      <MessagesContent />
    </Suspense>
  );
}
