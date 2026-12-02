'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { chatService } from '@/services/chat.service';
import { meetingService } from '@/services/meeting.service';
import { ChatMessage, Meeting } from '@/types';
import { Send, ChevronLeft, Trash2, Bot, User } from 'lucide-react';

const SUGGESTIONS = [
  'Toplantıda hangi kararlar alındı?',
  'Hangi görevler bana verildi?',
  'Bir sonraki toplantıda neler konuşulmalı?',
  'Toplantıda hangi sorunlardan bahsedildi?',
];

export default function MeetingChatPage() {
  const { id } = useParams<{ id: string }>();
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    Promise.all([
      meetingService.getById(id),
      chatService.getHistory(id),
    ]).then(([m, h]) => {
      setMeeting(m);
      setMessages(h);
    }).finally(() => setPageLoading(false));
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async (text?: string) => {
    const msg = (text ?? input).trim();
    if (!msg || loading) return;
    setInput('');

    // Optimistic update
    const temp: ChatMessage = { id: `temp-${Date.now()}`, role: 'user', content: msg, createdAt: new Date().toISOString() };
    setMessages((prev) => [...prev, temp]);
    setLoading(true);

    try {
      const { message } = await chatService.send(id, msg);
      setMessages((prev) => [...prev.filter((m) => m.id !== temp.id), temp, message]);
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== temp.id));
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const handleClear = async () => {
    if (!confirm('Sohbet geçmişini silmek istiyor musun?')) return;
    await chatService.clearHistory(id);
    setMessages([]);
  };

  if (pageLoading) {
    return (
      <div className="flex flex-col h-screen items-center justify-center">
        <div className="w-7 h-7 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-5 py-3.5 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <Link href={`/meetings/${id}`} className="text-gray-500 hover:text-gray-700">
            <ChevronLeft size={20} />
          </Link>
          <div>
            <h1 className="font-semibold text-gray-900 text-sm leading-tight">Toplantıya Sor</h1>
            {meeting && <p className="text-xs text-gray-400 truncate max-w-[200px]">{meeting.title}</p>}
          </div>
        </div>
        {messages.length > 0 && (
          <button
            onClick={handleClear}
            className="text-xs text-gray-400 hover:text-red-500 flex items-center gap-1 transition"
          >
            <Trash2 size={13} /> Temizle
          </button>
        )}
      </div>

      {/* Mesajlar */}
      <div className="flex-1 overflow-y-auto px-4 py-5 space-y-4">
        {/* Boş durum */}
        {messages.length === 0 && (
          <div className="text-center pt-10">
            <div className="w-14 h-14 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Bot size={26} className="text-indigo-600" />
            </div>
            <p className="font-medium text-gray-800 mb-1">Toplantı Asistanı</p>
            <p className="text-sm text-gray-400 mb-6">Bu toplantı hakkında soru sor</p>
            <div className="flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="text-xs bg-white border border-gray-200 text-gray-600 px-3 py-2 rounded-full hover:border-indigo-400 hover:text-indigo-600 transition"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Mesaj baloncukları */}
        {messages.map((m) => (
          <div key={m.id} className={`flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${m.role === 'user' ? 'bg-blue-600' : 'bg-indigo-100'}`}>
              {m.role === 'user'
                ? <User size={14} className="text-white" />
                : <Bot size={14} className="text-indigo-600" />
              }
            </div>
            <div className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
              m.role === 'user'
                ? 'bg-blue-600 text-white rounded-br-sm'
                : 'bg-white border border-gray-200 text-gray-800 rounded-bl-sm'
            }`}>
              {m.content}
            </div>
          </div>
        ))}

        {/* Yazıyor göstergesi */}
        {loading && (
          <div className="flex gap-3">
            <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center shrink-0">
              <Bot size={14} className="text-indigo-600" />
            </div>
            <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-sm px-4 py-3">
              <div className="flex gap-1 items-center h-5">
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input alanı */}
      <div className="bg-white border-t border-gray-200 px-4 py-3 shrink-0">
        <div className="flex gap-2 items-end max-w-3xl mx-auto">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Toplantı hakkında bir şey sor... (Enter gönder)"
            rows={1}
            className="flex-1 border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none max-h-32"
            style={{ overflowY: input.split('\n').length > 3 ? 'auto' : 'hidden' }}
          />
          <button
            onClick={() => send()}
            disabled={loading || !input.trim()}
            className="bg-indigo-600 text-white p-2.5 rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition shrink-0"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
