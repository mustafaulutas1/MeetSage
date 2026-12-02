'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useWebRTC } from '@/hooks/useWebRTC';
import { meetingService } from '@/services/meeting.service';
import {
  Mic, MicOff, Video, VideoOff, PhoneOff,
  Loader2, CheckCircle2, AlertCircle,
} from 'lucide-react';

export default function MeetingRoomPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const localVideoRef  = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

  const [meetingTitle, setMeetingTitle]   = useState('');
  const [showTitleModal, setShowTitleModal] = useState(true);
  const [uploadStatus, setUploadStatus]   = useState<'idle' | 'uploading' | 'done' | 'error'>('idle');
  const [createdMeetingId, setCreatedMeetingId] = useState<string | null>(null);

  // Görüşme bitince kaydı analiz için yükle
  const handleCallEnded = async () => {
    if (!recordingBlob || !meetingTitle) return;
    setUploadStatus('uploading');
    try {
      const file = new File([recordingBlob], 'toplanti-kaydi.webm', { type: 'audio/webm' });
      const meeting = await meetingService.upload(meetingTitle, `Oda: ${roomId}`, file);
      setCreatedMeetingId(meeting.id);
      setUploadStatus('done');
    } catch {
      setUploadStatus('error');
    }
  };

  const {
    localStream, remoteStream,
    remoteUserName, connectionState,
    isMuted, isCamOff, recordingBlob, error,
    toggleMute, toggleCamera, endCall,
  } = useWebRTC({
    roomId:   roomId ?? '',
    userName: user?.name ?? 'Kullanıcı',
    userId:   user?.id ?? '',
    onCallEnded: handleCallEnded,
  });

  // Yerel video
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  // Uzak video
  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  // Auth yüklenirken + giriş yoksa yönlendir
  // — tüm hook'lar çağrıldıktan SONRA erken return
  useEffect(() => {
    if (!authLoading && !user) {
      localStorage.setItem('redirectAfterLogin', `/meeting-room/${roomId}`);
      router.push('/auth/login');
    }
  }, [authLoading, user, roomId, router]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return null;

  // ── Görüşme bitti ekranı ──────────────────────────────────────────────────
  if (connectionState === 'ended') {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center px-4">
        <div className="bg-gray-800 rounded-2xl p-8 w-full max-w-md text-white text-center">
          <div className="w-16 h-16 bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
            <PhoneOff size={28} className="text-red-400" />
          </div>
          <h2 className="text-xl font-bold mb-2">Görüşme Bitti</h2>

          {uploadStatus === 'uploading' && (
            <div className="flex items-center justify-center gap-2 text-blue-400 mt-4">
              <Loader2 size={18} className="animate-spin" />
              <span className="text-sm">Kayıt analiz için yükleniyor...</span>
            </div>
          )}

          {uploadStatus === 'done' && (
            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-center gap-2 text-green-400">
                <CheckCircle2 size={18} />
                <span className="text-sm">Toplantı kaydı yüklendi, analiz ediliyor.</span>
              </div>
              <button
                onClick={() => router.push(`/meetings/${createdMeetingId}`)}
                className="w-full bg-blue-600 text-white py-2.5 rounded-xl font-medium hover:bg-blue-700 transition"
              >
                Toplantı Analizini Gör
              </button>
            </div>
          )}

          {uploadStatus === 'error' && (
            <div className="flex items-center justify-center gap-2 text-red-400 mt-4">
              <AlertCircle size={18} />
              <span className="text-sm">Yükleme başarısız. Manuel yükleyebilirsin.</span>
            </div>
          )}

          {uploadStatus === 'idle' && (
            <button
              onClick={() => router.push('/dashboard')}
              className="w-full bg-gray-600 text-white py-2.5 rounded-xl font-medium hover:bg-gray-500 transition mt-4"
            >
              Dashboard'a Dön
            </button>
          )}
        </div>
      </div>
    );
  }

  // ── Ana görüşme ekranı ────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      {/* Başlık modal */}
      {showTitleModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center px-4">
          <div className="bg-gray-800 rounded-2xl p-6 w-full max-w-sm text-white">
            <h2 className="text-lg font-bold mb-1">Toplantı Adı</h2>
            <p className="text-gray-400 text-sm mb-4">Görüşme bitince bu isimle kaydedilecek.</p>
            <input
              autoFocus
              value={meetingTitle}
              onChange={(e) => setMeetingTitle(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && meetingTitle.trim() && setShowTitleModal(false)}
              placeholder="ör. Haftalık sprint toplantısı"
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4"
            />
            <button
              disabled={!meetingTitle.trim()}
              onClick={() => setShowTitleModal(false)}
              className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-medium disabled:opacity-50 hover:bg-blue-700 transition"
            >
              Toplantıya Başla
            </button>
          </div>
        </div>
      )}

      {/* Hata */}
      {error && (
        <div className="bg-red-900 text-red-200 text-sm px-4 py-2 text-center">
          {error}
        </div>
      )}

      {/* Video alanı */}
      <div className="flex-1 relative bg-gray-900 flex items-center justify-center">

        {/* Uzak video — büyük */}
        <div className="w-full h-full flex items-center justify-center">
          {remoteStream ? (
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="max-h-[calc(100vh-100px)] max-w-full rounded-xl object-cover"
            />
          ) : (
            <div className="text-center text-gray-500">
              {connectionState === 'waiting-permission' ? (
                <div className="space-y-3">
                  <div className="w-10 h-10 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-sm text-yellow-400 font-medium">Kamera/mikrofon izni bekleniyor...</p>
                  <p className="text-xs text-gray-500">Tarayıcının izin penceresine "İzin Ver" de</p>
                </div>
              ) : connectionState === 'connecting' ? (
                <div className="space-y-3">
                  <Loader2 size={36} className="animate-spin mx-auto text-blue-500" />
                  <p className="text-sm">
                    {remoteUserName
                      ? `${remoteUserName} ile bağlantı kuruluyor...`
                      : 'Karşı taraf bekleniyor...'}
                  </p>
                  {!remoteUserName && (
                    <p className="text-xs text-gray-600">Toplantı linkini paylaşmayı unutma</p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-gray-600">Bağlanılıyor...</p>
              )}
            </div>
          )}
        </div>

        {/* Yerel video — küçük köşede */}
        <div className="absolute bottom-4 right-4 w-36 h-24 md:w-48 md:h-32 rounded-xl overflow-hidden border-2 border-gray-700 bg-gray-800 shadow-lg">
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
          {isCamOff && (
            <div className="absolute inset-0 bg-gray-800 flex items-center justify-center">
              <VideoOff size={20} className="text-gray-500" />
            </div>
          )}
          <div className="absolute bottom-1 left-1 text-xs text-white bg-black/50 px-1.5 py-0.5 rounded">
            Sen
          </div>
        </div>

        {/* Bağlandı badge */}
        {connectionState === 'connected' && remoteUserName && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-green-600/90 text-white text-xs px-3 py-1.5 rounded-full">
            {remoteUserName} ile bağlandı
          </div>
        )}
      </div>

      {/* Kontrol çubuğu */}
      <div className="bg-gray-800 border-t border-gray-700 px-6 py-4 flex items-center justify-center gap-4">
        <ControlButton
          onClick={toggleMute}
          active={isMuted}
          activeIcon={<MicOff size={20} />}
          inactiveIcon={<Mic size={20} />}
          activeClass="bg-red-600 hover:bg-red-700"
          inactiveClass="bg-gray-600 hover:bg-gray-500"
          label={isMuted ? 'Sesi Aç' : 'Sesi Kapat'}
        />
        <ControlButton
          onClick={toggleCamera}
          active={isCamOff}
          activeIcon={<VideoOff size={20} />}
          inactiveIcon={<Video size={20} />}
          activeClass="bg-red-600 hover:bg-red-700"
          inactiveClass="bg-gray-600 hover:bg-gray-500"
          label={isCamOff ? 'Kamerayı Aç' : 'Kamerayı Kapat'}
        />
        <button
          onClick={endCall}
          className="bg-red-600 hover:bg-red-700 text-white w-14 h-14 rounded-full flex items-center justify-center transition shadow-lg"
          title="Görüşmeyi Bitir"
        >
          <PhoneOff size={22} />
        </button>
      </div>
    </div>
  );
}

// ── Alt bileşen ───────────────────────────────────────────────────────────────
function ControlButton({ onClick, active, activeIcon, inactiveIcon, activeClass, inactiveClass, label }: {
  onClick: () => void;
  active: boolean;
  activeIcon: React.ReactNode;
  inactiveIcon: React.ReactNode;
  activeClass: string;
  inactiveClass: string;
  label: string;
}) {
  return (
    <div className="flex flex-col items-center gap-1">
      <button
        onClick={onClick}
        className={`w-12 h-12 rounded-full flex items-center justify-center text-white transition ${active ? activeClass : inactiveClass}`}
      >
        {active ? activeIcon : inactiveIcon}
      </button>
      <span className="text-xs text-gray-400">{label}</span>
    </div>
  );
}
