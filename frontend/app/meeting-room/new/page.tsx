'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { roomService } from '@/services/room.service';
import { Video, Copy, Check, ArrowRight } from 'lucide-react';

export default function NewMeetingRoomPage() {
  const router = useRouter();
  const [roomData, setRoomData] = useState<{ roomId: string; roomUrl: string } | null>(null);
  const [loading, setLoading]   = useState(false);
  const [copied, setCopied]     = useState(false);

  const createRoom = async () => {
    setLoading(true);
    try {
      const data = await roomService.create();
      setRoomData(data);
    } finally {
      setLoading(false);
    }
  };

  const copyCode = () => {
    if (!roomData) return;
    navigator.clipboard.writeText(roomData.roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center px-4">
      <div className="bg-gray-800 rounded-2xl p-8 w-full max-w-sm text-white text-center">

        {/* Logo */}
        <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-5">
          <Video size={28} />
        </div>
        <h1 className="text-2xl font-bold mb-1">Yeni Toplantı</h1>
        <p className="text-gray-400 text-sm mb-7">
          Oluştur, kodu paylaş, bağlan
        </p>

        {!roomData ? (
          <button
            onClick={createRoom}
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 disabled:opacity-50 transition flex items-center justify-center gap-2"
          >
            {loading
              ? <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              : <Video size={18} />
            }
            {loading ? 'Oluşturuluyor...' : 'Toplantı Oluştur'}
          </button>
        ) : (
          <div className="space-y-5">

            {/* Toplantı kodu — büyük, belirgin */}
            <div className="bg-gray-900 rounded-2xl px-6 py-5">
              <p className="text-xs text-gray-500 mb-2 uppercase tracking-widest">Toplantı Kodu</p>
              <div className="text-4xl font-bold tracking-[0.3em] text-white">
                {roomData.roomId}
              </div>
              <p className="text-xs text-gray-500 mt-2">Bu kodu karşı tarafa gönder</p>
            </div>

            {/* Kopyala butonu */}
            <button
              onClick={copyCode}
              className={`w-full py-2.5 rounded-xl font-medium text-sm transition flex items-center justify-center gap-2 ${
                copied
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-700 hover:bg-gray-600 text-white'
              }`}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? 'Kod Kopyalandı!' : 'Kodu Kopyala'}
            </button>

            {/* Toplantıya gir */}
            <button
              onClick={() => router.push(`/meeting-room/${roomData.roomId}`)}
              className="w-full bg-green-600 text-white py-3 rounded-xl font-medium hover:bg-green-700 transition flex items-center justify-center gap-2"
            >
              <ArrowRight size={18} />
              Toplantıya Gir
            </button>
          </div>
        )}

        {/* Koda katıl linki */}
        <div className="mt-6 pt-5 border-t border-gray-700">
          <p className="text-xs text-gray-500 mb-3">Bir toplantı kodun mu var?</p>
          <button
            onClick={() => router.push('/meeting-room/join')}
            className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2.5 rounded-xl text-sm font-medium transition"
          >
            Koda Katıl
          </button>
        </div>
      </div>
    </div>
  );
}
