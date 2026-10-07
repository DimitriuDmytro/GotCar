'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Send,
  MessageSquare,
  Car,
  ShieldCheck,
  PlusCircle,
  Loader2,
} from 'lucide-react';
import { api } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { useAuth } from '@/context/AuthContext';
import { formatVehicleTitle } from '@/components/common/VehicleTitle';

function formatChatTime(dateStr?: string | null): string {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function MessagesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlConvId = searchParams.get('convId');
  const { user, openAuthModal, isAdmin } = useAuth();

  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isAdmin) {
      router.replace(urlConvId ? `/admin/messages?convId=${urlConvId}` : '/admin/messages');
    }
  }, [isAdmin, router, urlConvId]);

  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConv, setActiveConv] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isCreatingConv, setIsCreatingConv] = useState(false);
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
          } else if (res.conversations.length > 0 && !activeConv) {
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

  // Periodic polling for conversations list (e.g. unread counters, new dialogues)
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(async () => {
      try {
        const res = await api.getConversations();
        if (res.success && res.conversations) {
          setConversations(res.conversations);
        }
      } catch (err) {
        // silent
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [user]);

  // Load messages and setup real-time / polling when activeConv changes
  useEffect(() => {
    if (!activeConv) return;

    let isMounted = true;

    async function loadMessages() {
      try {
        const res = await api.getMessages(activeConv.id);
        if (isMounted && res.success && res.messages) {
          setMessages(res.messages);
        }
      } catch (err) {
        console.error('Error loading messages:', err);
      }
    }
    loadMessages();

    // Setup Socket if available
    try {
      const token = typeof window !== 'undefined' ? (localStorage.getItem('godcar_token') || undefined) : undefined;
      const socket = getSocket(token);
      socketRef.current = socket;

      if (socket && socket.connected) {
        socket.emit('conversation:join', activeConv.id);
      }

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
        isMounted = false;
        if (socket.connected) {
          socket.emit('conversation:leave', activeConv.id);
        }
        socket.off('message:receive', handleReceive);
        socket.off('typing:start', handleTypingStart);
        socket.off('typing:stop', handleTypingStop);
      };
    } catch (e) {
      // Socket not available, purely use REST + polling
    }

    return () => {
      isMounted = false;
    };
  }, [activeConv?.id, user]);

  // Polling fallback for messages when socket is disconnected
  useEffect(() => {
    if (!activeConv?.id) return;

    const interval = setInterval(async () => {
      // If socket is not connected, poll messages
      if (!socketRef.current?.connected) {
        try {
          const res = await api.getMessages(activeConv.id);
          if (res.success && res.messages) {
            setMessages((prev) => {
              if (res.messages.length !== prev.length || (res.messages[res.messages.length - 1]?.id !== prev[prev.length - 1]?.id)) {
                return res.messages;
              }
              return prev;
            });
          }
        } catch (e) {
          // silent error
        }
      }
    }, 3500);

    return () => clearInterval(interval);
  }, [activeConv?.id]);

  // Scroll to bottom on message updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleStartSupportChat = async () => {
    if (isCreatingConv) return;
    setIsCreatingConv(true);
    try {
      const res = await api.createConversation({ subject: 'Загальне звернення до підтримки GotCar' });
      if (res.success && res.conversation) {
        setConversations((prev) => {
          const exists = prev.some((c) => c.id === res.conversation.id);
          return exists ? prev : [res.conversation, ...prev];
        });
        setActiveConv(res.conversation);
      }
    } catch (err) {
      console.error('Error creating conversation:', err);
    } finally {
      setIsCreatingConv(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !activeConv || isSending) return;

    const textToSend = inputText.trim();
    setInputText('');
    setIsSending(true);

    try {
      // 1. Emit via socket if connected
      if (socketRef.current && socketRef.current.connected) {
        socketRef.current.emit('message:send', {
          conversationId: activeConv.id,
          text: textToSend,
        });
        socketRef.current.emit('typing:stop', { conversationId: activeConv.id });
      }

      // 2. Always persist message to Supabase via REST API
      const res = await api.sendMessage(activeConv.id, { text: textToSend });
      if (res.success && res.message) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === res.message.id)) return prev;
          return [...prev, res.message];
        });

        // Update last message in local conversation list
        setConversations((prev) =>
          prev.map((c) =>
            c.id === activeConv.id
              ? { ...c, lastMessageText: textToSend, lastMessageAt: new Date().toISOString() }
              : c
          )
        );
      }
    } catch (err) {
      console.error('Send message error:', err);
    } finally {
      setIsSending(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputText(e.target.value);
    if (socketRef.current && socketRef.current.connected && activeConv) {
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
        <h1 className="text-xl font-bold text-white">Чат з командою GotCar</h1>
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
          <div className="p-4 border-b border-white/10 bg-[#121927] flex items-center justify-between">
            <h2 className="font-extrabold text-base text-white flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#246BFD]" />
              <span>Повідомлення</span>
            </h2>
            <button
              onClick={handleStartSupportChat}
              disabled={isCreatingConv}
              title="Почати діалог з менеджером"
              className="p-1.5 text-xs text-[#246BFD] hover:text-white bg-[#246BFD]/10 hover:bg-[#246BFD] rounded-lg transition-colors flex items-center gap-1 font-semibold"
            >
              {isCreatingConv ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <PlusCircle className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">Новий</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-white/5">
            {conversations.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#8491A5] space-y-3">
                <p>Немає активних діалогів.</p>
                <button
                  onClick={handleStartSupportChat}
                  disabled={isCreatingConv}
                  className="w-full py-2.5 px-3 bg-[#246BFD] hover:bg-[#1D58D8] text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-[#246BFD]/20 flex items-center justify-center gap-1.5"
                >
                  {isCreatingConv ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MessageSquare className="w-3.5 h-3.5" />}
                  <span>Написати менеджеру</span>
                </button>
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
                      G
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-white truncate">
                          {conv.subject || 'Підтримка GotCar'}
                        </span>
                        <span className="text-[10px] text-[#8491A5]">
                          {isMounted && conv.lastMessageAt ? formatChatTime(conv.lastMessageAt) : ''}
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
                      Підтримка клієнтів GotCar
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
                {messages.length === 0 ? (
                  <div className="text-center py-12 text-xs text-[#8491A5] space-y-1">
                    <p className="font-semibold text-white/80">Почніть розмову</p>
                    <p>Напишіть ваше запитання або побажання щодо автомобіля, і менеджер відповість вам найближчим часом.</p>
                  </div>
                ) : (
                  messages.map((m) => {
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
                              <span>Менеджер GotCar</span>
                            </span>
                          )}
                          <span>•</span>
                          <span>{isMounted ? formatChatTime(m.createdAt) : ''}</span>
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
                  })
                )}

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
                  disabled={isSending}
                  className="flex-1 bg-[#080D18] border border-white/10 rounded-2xl px-4 py-3 text-xs sm:text-sm text-white focus:outline-none focus:border-[#246BFD] disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={!inputText.trim() || isSending}
                  className="p-3 bg-[#246BFD] hover:bg-[#1D58D8] text-white rounded-2xl transition-all shadow-md shadow-[#246BFD]/25 disabled:opacity-50"
                >
                  {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-[#8491A5] p-8 space-y-4 bg-[#151E2E] text-center">
              <div className="w-16 h-16 rounded-2xl bg-[#246BFD]/10 text-[#246BFD] flex items-center justify-center border border-[#246BFD]/20">
                <MessageSquare className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <p className="text-base font-bold text-white">Оберіть діалог або почніть новий</p>
                <p className="text-xs text-[#8491A5] max-w-sm">
                  Менеджери GotCar на зв’язку та готові відповісти на будь-які ваші запитання щодо купівлі, підбору чи продажу авто.
                </p>
              </div>
              <button
                onClick={handleStartSupportChat}
                disabled={isCreatingConv}
                className="py-2.5 px-6 bg-[#246BFD] hover:bg-[#1D58D8] text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-[#246BFD]/25 flex items-center gap-2"
              >
                {isCreatingConv ? <Loader2 className="w-4 h-4 animate-spin" /> : <MessageSquare className="w-4 h-4" />}
                <span>Написати менеджеру</span>
              </button>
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
