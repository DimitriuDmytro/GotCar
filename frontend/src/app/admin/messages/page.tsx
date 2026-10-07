'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Send,
  MessageSquare,
  Car,
  CheckCheck,
  User,
  Phone,
  Search,
  ExternalLink,
  Clock,
  Sparkles,
  RefreshCw,
  Wifi,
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

function getClientDisplayName(u: any): string {
  if (!u) return 'Клієнт';
  const prof = Array.isArray(u.profile) ? u.profile[0] : u.profile;
  if (prof?.firstName) {
    return `${prof.firstName} ${prof.lastName || ''}`.trim();
  }
  return prof?.name || u.email || 'Клієнт';
}

function AdminMessagesContent() {
  const searchParams = useSearchParams();
  const urlConvId = searchParams.get('convId');
  const { user } = useAuth();

  const [isMounted, setIsMounted] = useState(false);
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConv, setActiveConv] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<any>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Quick reply templates
  const quickTemplates = [
    'Доброго дня! Автомобіль в наявності.',
    'Запрошуємо вас на огляд та тест-драйв у зручний для вас час.',
    'VIN-код повністю перевірено, автомобіль юридично чистий.',
    'Коли вам зручно зідзвонитися з нашим менеджером?',
  ];

  // Load conversations
  const loadConversations = async () => {
    try {
      const res = await api.getConversations();
      if (res.success && res.conversations) {
        setConversations(res.conversations);

        if (urlConvId) {
          const found = res.conversations.find((c: any) => c.id === urlConvId);
          if (found) setActiveConv(found);
          else if (res.conversations.length > 0 && !activeConv) setActiveConv(res.conversations[0]);
        } else if (res.conversations.length > 0 && !activeConv) {
          setActiveConv(res.conversations[0]);
        }
      }
    } catch (err) {
      console.error('Error loading admin conversations:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, [urlConvId]);

  // Load messages when active conversation changes & Setup Socket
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

    // Setup socket connection safely
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('godcar_token') || undefined : undefined;
      const socket = getSocket(token);
      socketRef.current = socket;

      if (socket) {
        socket.on('connect', () => {
          setSocketConnected(true);
        });

        socket.on('disconnect', () => {
          setSocketConnected(false);
        });

        if (socket.connected) {
          socket.emit('conversation:join', activeConv.id);
        }

        const handleReceive = (msg: any) => {
          if (msg.conversationId === activeConv.id) {
            setMessages((prev) => {
              if (prev.some((m) => m.id === msg.id)) return prev;
              return [...prev, msg];
            });
          }
          loadConversations();
        };

        const handleTypingStart = (data: any) => {
          if (data.conversationId === activeConv.id && data.userId !== user?.id) {
            setIsTyping(true);
          }
        };

        const handleTypingStop = (data: any) => {
          if (data.conversationId === activeConv.id && data.userId !== user?.id) {
            setIsTyping(false);
          }
        };

        socket.on('message:receive', handleReceive);
        socket.on('typing:start', handleTypingStart);
        socket.on('typing:stop', handleTypingStop);

        return () => {
          try {
            socket.emit('conversation:leave', activeConv.id);
            socket.off('message:receive', handleReceive);
            socket.off('typing:start', handleTypingStart);
            socket.off('typing:stop', handleTypingStop);
          } catch {}
        };
      }
    } catch (e) {
      // Fallback to polling
    }
  }, [activeConv?.id]);

  // Periodic polling for conversations list in admin
  useEffect(() => {
    const interval = setInterval(() => {
      loadConversations();
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  // Periodic polling for active conversation messages if socket is disconnected
  useEffect(() => {
    if (!activeConv?.id) return;
    const interval = setInterval(async () => {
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

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !activeConv) return;

    const textToSend = inputText.trim();
    setInputText('');

    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('message:send', {
        conversationId: activeConv.id,
        text: textToSend,
      });
      socketRef.current.emit('typing:stop', { conversationId: activeConv.id });
    }

    try {
      const res = await api.sendMessage(activeConv.id, { text: textToSend });
      if (res.success && res.message) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === res.message.id)) return prev;
          return [...prev, res.message];
        });
        setConversations((prev) =>
          prev.map((c) =>
            c.id === activeConv.id
              ? { ...c, lastMessageText: textToSend, lastMessageAt: new Date().toISOString() }
              : c
          )
        );
      }
    } catch (err) {
      console.error('Error sending message:', err);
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

  const handleApplyTemplate = (text: string) => {
    setInputText(text);
  };

  // Filter conversations by query
  const filteredConversations = conversations.filter((c) => {
    const q = searchQuery.toLowerCase();
    const email = c.user?.email?.toLowerCase() || '';
    const name = getClientDisplayName(c.user).toLowerCase();
    const phone = c.user?.phone || '';
    const title = c.listing?.title?.toLowerCase() || '';
    const subject = c.subject?.toLowerCase() || '';
    return email.includes(q) || name.includes(q) || phone.includes(q) || title.includes(q) || subject.includes(q);
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white flex items-center gap-3">
            <span>Чат з клієнтами</span>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#246BFD]/20 text-[#246BFD] border border-[#246BFD]/30 uppercase tracking-wider">
              Live Support
            </span>
          </h1>
          <p className="text-xs text-[#8491A5] mt-1">
            Оперативне консультування клієнтів щодо продажу, огляду автомобілів та бронювання
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#151E2E] border border-white/5 text-xs">
            <span className={`w-2 h-2 rounded-full ${socketConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
            <span className="text-[#8491A5] text-[11px]">
              {socketConnected ? 'WebSocket активний' : 'Підключено'}
            </span>
          </div>

          <button
            onClick={loadConversations}
            className="p-2 rounded-xl bg-[#151E2E] hover:bg-[#1E2A3F] border border-white/5 text-[#8491A5] hover:text-white transition-colors"
            title="Оновити список повідомлень"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Centered Chat Card in Dark Style */}
      <div className="bg-[#151E2E] border border-white/10 rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 h-[720px]">
        {/* Left Column: Dialogues List (4 cols) */}
        <div className="lg:col-span-4 border-r border-white/10 flex flex-col bg-[#0D1522]">
          {/* Search Bar */}
          <div className="p-4 border-b border-white/10">
            <div className="relative">
              <Search className="w-4 h-4 text-[#8491A5] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Пошук клієнта, авто чи email..."
                className="w-full bg-[#080D18] border border-white/10 rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-white placeholder:text-[#8491A5] focus:outline-none focus:border-[#246BFD]"
              />
            </div>
          </div>

          {/* List of Conversations */}
          <div className="flex-1 overflow-y-auto divide-y divide-white/5">
            {isLoading ? (
              <div className="p-8 text-center text-xs text-[#8491A5]">Завантаження діалогів...</div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#8491A5] space-y-2">
                <MessageSquare className="w-8 h-8 text-[#8491A5]/40 mx-auto" />
                <p>Не знайдено активних діалогів.</p>
                <p className="text-[11px] opacity-70">
                  Коли клієнт натискає «Написати в чаті» на сторінці авто, діалог зʼявляється тут.
                </p>
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const isSelected = activeConv?.id === conv.id;
                const clientName = getClientDisplayName(conv.user);
                const hasCar = Boolean(conv.listing);

                return (
                  <button
                    key={conv.id}
                    onClick={() => setActiveConv(conv)}
                    className={`w-full text-left p-4 transition-all flex items-start gap-3 relative ${
                      isSelected
                        ? 'bg-[#182337] border-l-4 border-l-[#246BFD]'
                        : 'hover:bg-[#121B2A]'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-2xl bg-[#246BFD]/20 text-[#246BFD] flex items-center justify-center font-bold text-xs shrink-0 border border-[#246BFD]/30">
                      {(clientName || 'U')[0]?.toUpperCase() || 'U'}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="font-bold text-xs text-white truncate">
                          {clientName}
                        </span>
                        <span className="text-[10px] text-[#8491A5] shrink-0 flex items-center gap-1 font-mono">
                          {isMounted ? formatChatTime(conv.lastMessageAt || conv.createdAt) : ''}
                        </span>
                      </div>

                      {hasCar && (
                        <div className="flex items-center gap-1 text-[11px] font-semibold text-[#246BFD] mb-1 truncate">
                          <Car className="w-3 h-3 shrink-0" />
                          <span className="truncate">{conv.listing.title}</span>
                        </div>
                      )}

                      <p className="text-[11px] text-[#8491A5] truncate leading-tight">
                        {conv.lastMessageText || 'Немає повідомлень'}
                      </p>
                    </div>

                    {conv.unreadAdminCount > 0 && (
                      <span className="w-5 h-5 rounded-full bg-[#246BFD] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                        {conv.unreadAdminCount}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Active Dialogue & Message Thread (8 cols) */}
        {activeConv ? (
          <div className="lg:col-span-8 flex flex-col bg-[#151E2E]">
            {/* Header: Client & Car Information */}
            <div className="p-4 px-6 border-b border-white/10 bg-[#121927] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#246BFD] text-white flex items-center justify-center font-bold text-sm shadow-md shadow-[#246BFD]/25 shrink-0">
                  {(getClientDisplayName(activeConv.user) || 'U')[0]?.toUpperCase() || 'U'}
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white flex items-center gap-2">
                    <span>{getClientDisplayName(activeConv.user)}</span>
                    <span className="text-[10px] bg-white/10 text-white font-semibold px-2 py-0.5 rounded-full">
                      Клієнт
                    </span>
                  </h3>
                  <div className="flex items-center gap-3 text-[11px] text-[#8491A5] mt-0.5">
                    <span>{activeConv.user?.email || 'Користувач GotCar'}</span>
                    {activeConv.user?.phone && (
                      <a
                        href={`tel:${String(activeConv.user.phone).replace(/\s+/g, '')}`}
                        className="text-[#246BFD] hover:underline flex items-center gap-1 font-mono font-bold"
                      >
                        <Phone className="w-3 h-3" />
                        <span>{activeConv.user.phone}</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Linked Car Info (if applicable) */}
              {activeConv.listing && (
                <div className="flex items-center gap-3 p-2 px-3 rounded-2xl bg-[#080D18] border border-white/10 shrink-0">
                  {activeConv.listing.photos?.[0]?.url && (
                    <img
                      src={activeConv.listing.photos[0].url}
                      alt=""
                      className="w-10 h-10 rounded-xl object-cover shrink-0"
                    />
                  )}
                  <div className="text-left">
                    <div className="text-xs font-bold text-white truncate max-w-[150px]">
                      {formatVehicleTitle(activeConv.listing)}
                    </div>
                    <div className="text-[11px] text-emerald-400 font-bold">
                      ${activeConv.listing.priceUsd?.toLocaleString()} USD
                    </div>
                  </div>
                  <Link
                    href={`/cars/${activeConv.listing.id}`}
                    target="_blank"
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[#8491A5] hover:text-white transition-colors"
                    title="Відкрити авто на сайті"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>

            {/* Messages Scroll Area */}
            <div className="flex-1 p-6 overflow-y-auto space-y-4 bg-[#0B111D]">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-[#8491A5] space-y-2">
                  <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-[#8491A5]">
                    <MessageSquare className="w-6 h-6" />
                  </div>
                  <p className="text-xs font-semibold">Початок листування з клієнтом</p>
                  <p className="text-[11px] opacity-70">
                    Напишіть перше повідомлення або скористайтесь готовими швидкими відповідями нижче
                  </p>
                </div>
              ) : (
                messages.map((msg, idx) => {
                  const isMe = msg.senderId === user?.id || msg.sender?.role === 'ADMIN';

                  return (
                    <div
                      key={msg.id || idx}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} space-y-1`}
                    >
                      <div className="flex items-center gap-1.5 text-[10px] text-[#8491A5] px-1">
                        <span className={isMe ? 'font-bold text-sky-400' : 'font-semibold text-white'}>
                          {isMe ? 'Ви (Адміністратор)' : getClientDisplayName(activeConv.user)}
                        </span>
                        <span>•</span>
                        <span>
                          {isMounted ? formatChatTime(msg.createdAt) : ''}
                        </span>
                      </div>

                      <div
                        className={`max-w-[75%] p-3.5 rounded-2xl text-xs leading-relaxed ${
                          isMe
                            ? 'bg-[#246BFD] text-white rounded-tr-none shadow-md shadow-[#246BFD]/20'
                            : 'bg-[#151E2E] text-white border border-white/10 rounded-tl-none'
                        }`}
                      >
                        <p className="whitespace-pre-line break-words">{msg.text}</p>
                      </div>

                      {isMe && (
                        <div className="flex items-center gap-1 text-[10px] text-[#8491A5] px-1">
                          <CheckCheck className="w-3 h-3 text-[#246BFD]" />
                          <span>Надіслано</span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}

              {/* Typing indicator */}
              {isTyping && (
                <div className="flex items-center gap-2 text-xs text-[#8491A5] py-2 px-3 rounded-xl bg-[#151E2E] border border-white/5 w-fit animate-pulse">
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#246BFD] animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#246BFD] animate-bounce [animation-delay:0.2s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#246BFD] animate-bounce [animation-delay:0.4s]" />
                  </div>
                  <span className="text-[11px]">Клієнт друкує відповідь...</span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Quick Templates Bar */}
            <div className="p-2 px-6 bg-[#0E1522] border-t border-white/5 flex items-center gap-2 overflow-x-auto">
              <span className="text-[10px] font-bold text-[#8491A5] uppercase tracking-wider shrink-0 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-[#246BFD]" />
                <span>Швидкі відповіді:</span>
              </span>
              {quickTemplates.map((tpl, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleApplyTemplate(tpl)}
                  className="px-2.5 py-1 rounded-lg bg-[#151E2E] hover:bg-[#246BFD]/20 hover:text-white border border-white/5 text-[11px] text-[#8491A5] whitespace-nowrap transition-colors"
                >
                  {tpl}
                </button>
              ))}
            </div>

            {/* Message Input Box */}
            <form onSubmit={handleSendMessage} className="p-4 px-6 bg-[#121927] border-t border-white/10 flex items-center gap-3">
              <input
                type="text"
                value={inputText}
                onChange={handleInputChange}
                placeholder="Напишіть відповідь клієнту (Enter для відправки)..."
                className="flex-1 bg-[#080D18] border border-white/10 rounded-2xl px-4 py-3 text-xs text-white placeholder:text-[#8491A5] focus:outline-none focus:border-[#246BFD] transition-colors"
              />
              <button
                type="submit"
                disabled={!inputText.trim()}
                className="px-5 py-3 rounded-2xl bg-[#246BFD] hover:bg-[#1D58D8] text-white text-xs font-bold shadow-lg shadow-[#246BFD]/30 transition-all disabled:opacity-40 flex items-center gap-2 shrink-0"
              >
                <span>Надіслати</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        ) : (
          <div className="lg:col-span-8 flex flex-col items-center justify-center p-8 bg-[#151E2E] text-center text-[#8491A5] space-y-3">
            <div className="w-16 h-16 rounded-3xl bg-[#080D18] border border-white/5 flex items-center justify-center text-[#246BFD]">
              <MessageSquare className="w-8 h-8" />
            </div>
            <h3 className="text-base font-bold text-white">Оберіть діалог зі списку</h3>
            <p className="text-xs max-w-sm">
              Виберіть будь-якого клієнта зліва, щоб переглянути історію листування та надати відповідь.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminMessagesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-[#8491A5]">Завантаження чату...</div>}>
      <AdminMessagesContent />
    </Suspense>
  );
}
