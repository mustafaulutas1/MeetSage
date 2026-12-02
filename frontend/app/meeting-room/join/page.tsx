'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Hash, ArrowRight } from 'lucide-react';

export default function JoinMeetingPage() {
  const router = useRouter();
  const [code, setCode]     = useState(['', '', '', '', '', '']);
  const [error, setError]   = useState('');
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  const handleChange = (i: number, val: string) => {
    // Sadece harf ve rakam, büyük harfe çevir
    const char = val.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(-1);
    const next = [...code];
    next[i] = char;
    setCode(next);
    setError('');

    // Sonraki kutuya geç
    if (char && i < 5) {
      inputs.current[i + 1]?.focus();
    }
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !code[i] && i > 0) {
      inputs.current[i - 1]?.focus();
    }
    if (e.key === 'Enter') handleJoin();
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
    const next = [...code];
    text.split('').forEach((c, i) => { if (i < 6) next[i] = c; });
    setCode(next);
    inputs.current[Math.min(text.length, 5)]?.focus();
  };

  const handleJoin = () => {
    const roomId = code.join('');
    if (roomId.length !== 6) {
      setError('6 haneli kodu eksiksiz gir.');
      return;
    }
    router.push(`/meeting-room/${roomId}`);
  };

  const isFull = code.every((c) => c !== '');

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center px-4">
      <div className="bg-gray-800 rounded-2xl p-8 w-full max-w-sm text-white text-center">

        <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-5">
          <Hash size={28} />
        </div>
        <h1 className="text-2xl font-bold mb-1">Toplantıya Katıl</h1>
        <p className="text-gray-400 text-sm mb-7">
          Sana gönderilen 6 haneli kodu gir
        </p>

        {/* 6 kutucuk */}
        <div className="flex justify-center gap-2 mb-5">
          {code.map((c, i) => (
            <input
              key={i}
              ref={(el) => { inputs.current[i] = el; }}
              type="text"
              inputMode="text"
              maxLength={1}
              value={c}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              onPaste={handlePaste}
              className={`w-11 h-14 text-center text-xl font-bold rounded-xl border-2 bg-gray-900 outline-none transition
                ${c ? 'border-blue-500 text-white' : 'border-gray-600 text-gray-400'}
                focus:border-blue-400`}
            />
          ))}
        </div>

        {error && (
          <p className="text-red-400 text-sm mb-4">{error}</p>
        )}

        <button
          onClick={handleJoin}
          disabled={!isFull}
          className="w-full bg-indigo-600 text-white py-3 rounded-xl font-medium hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
        >
          <ArrowRight size={18} />
          Katıl
        </button>

        <div className="mt-5 pt-5 border-t border-gray-700">
          <Link
            href="/meeting-room/new"
            className="text-sm text-gray-400 hover:text-white transition"
          >
            Yeni toplantı oluştur →
          </Link>
        </div>
      </div>
    </div>
  );
}
