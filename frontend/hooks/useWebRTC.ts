'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

interface UseWebRTCProps {
  roomId: string;
  userName: string;
  userId: string;
  onCallEnded?: () => void;
}

export type ConnectionState = 'idle' | 'waiting-permission' | 'connecting' | 'connected' | 'ended';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

export const useWebRTC = ({ roomId, userName, userId, onCallEnded }: UseWebRTCProps) => {
  const socketRef        = useRef<Socket | null>(null);
  const pcRef            = useRef<RTCPeerConnection | null>(null);
  const localStreamRef   = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunks   = useRef<Blob[]>([]);
  // Medya hazır olmadan gelen offer'ı sakla
  const pendingOfferRef  = useRef<RTCSessionDescriptionInit | null>(null);

  const [localStream,     setLocalStream]     = useState<MediaStream | null>(null);
  const [remoteStream,    setRemoteStream]     = useState<MediaStream | null>(null);
  const [remoteUserName,  setRemoteUserName]   = useState('');
  const [connectionState, setConnectionState]  = useState<ConnectionState>('idle');
  const [isMuted,         setIsMuted]          = useState(false);
  const [isCamOff,        setIsCamOff]         = useState(false);
  const [recordingBlob,   setRecordingBlob]    = useState<Blob | null>(null);
  const [error,           setError]            = useState('');

  // ── Medya al ───────────────────────────────────────────────────────────────
  const getMedia = useCallback(async (): Promise<MediaStream | null> => {
    setConnectionState('waiting-permission');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      setLocalStream(stream);
      setConnectionState('connecting');
      console.log('[WebRTC] Medya alındı');
      return stream;
    } catch (e) {
      console.error('[WebRTC] Medya hatası:', e);
      setError('Kamera/mikrofon erişimi reddedildi. Tarayıcı adres çubuğundaki kilit ikonuna tıklayıp izin ver.');
      setConnectionState('idle');
      return null;
    }
  }, []);

  // ── PeerConnection kur ─────────────────────────────────────────────────────
  const createPC = useCallback((stream: MediaStream, socket: Socket): RTCPeerConnection => {
    if (pcRef.current) pcRef.current.close();

    const pc = new RTCPeerConnection(ICE_SERVERS);
    pcRef.current = pc;

    stream.getTracks().forEach((track) => pc.addTrack(track, stream));

    pc.ontrack = (e) => {
      console.log('[WebRTC] Uzak stream alındı');
      setRemoteStream(e.streams[0]);
    };

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        socket.emit('ice-candidate', { roomId, candidate: e.candidate });
      }
    };

    pc.onconnectionstatechange = () => {
      console.log('[WebRTC] Bağlantı durumu:', pc.connectionState);
      if (pc.connectionState === 'connected') {
        setConnectionState('connected');
        startRecording(stream);
      }
      if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
        setConnectionState('ended');
        mediaRecorderRef.current?.stop();
        onCallEnded?.();
      }
    };

    return pc;
  }, [roomId, onCallEnded]);

  // ── Ses kaydı ──────────────────────────────────────────────────────────────
  const startRecording = useCallback((stream: MediaStream) => {
    recordedChunks.current = [];
    try {
      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunks.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunks.current, { type: 'audio/webm' });
        setRecordingBlob(blob);
      };
      recorder.start(1000);
      mediaRecorderRef.current = recorder;
    } catch (e) {
      console.warn('[WebRTC] Kayıt başlatılamadı:', e);
    }
  }, []);

  // ── Socket + WebRTC akışı ──────────────────────────────────────────────────
  useEffect(() => {
    if (!roomId || !userName) return;

    const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';
    const socket = io(SOCKET_URL, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('[Socket] Bağlandı:', socket.id);
      socket.emit('join-room', { roomId, userName, userId });
    });

    socket.on('connect_error', (e) => {
      setError('Sunucuya bağlanılamadı. Backend çalışıyor mu?');
      console.error('[Socket] Bağlantı hatası:', e.message);
    });

    // ── HOST: oda oluşturuldu ──────────────────────────────────────────────
    socket.on('room-created', async () => {
      console.log('[Socket] Host: oda oluşturuldu');
      // Hemen medyayı al, misafiri bekle
      await getMedia();
    });

    // ── HOST: misafir hazır → offer üret ─────────────────────────────────
    socket.on('guest-ready', async () => {
      console.log('[Socket] Host: misafir hazır, offer üretiliyor...');

      let stream = localStreamRef.current;
      if (!stream) {
        stream = await getMedia();
        if (!stream) return;
      }

      const pc = createPC(stream, socket);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      console.log('[WebRTC] Host offer gönderiyor...');
      socket.emit('offer', { roomId, offer });
    });

    // ── HOST: misafir katıldı (sadece isim için) ──────────────────────────
    socket.on('guest-joined', ({ guestName }: { guestName: string }) => {
      console.log('[Socket] Misafir adı alındı:', guestName);
      setRemoteUserName(guestName);
    });

    // ── MİSAFİR: odaya katıldı ────────────────────────────────────────────
    socket.on('room-joined', async ({ hostName }: { hostName: string }) => {
      console.log('[Socket] Misafir: odaya katıldı, host:', hostName);
      setRemoteUserName(hostName);

      // Önce medya al — izin penceresi açılır, kullanıcı izin verir
      const stream = await getMedia();
      if (!stream) return;

      // Medya hazır → host'a "hazırım" sinyali gönder
      socket.emit('guest-ready', { roomId });
      console.log('[Socket] Misafir: guest-ready gönderildi');

      // Eğer offer zaten gelmişse şimdi işle
      if (pendingOfferRef.current) {
        console.log('[WebRTC] Bekleyen offer işleniyor...');
        const pc = createPC(stream, socket);
        await pc.setRemoteDescription(new RTCSessionDescription(pendingOfferRef.current));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('answer', { roomId, answer });
        pendingOfferRef.current = null;
      }
    });

    // ── MİSAFİR: offer geldi ─────────────────────────────────────────────
    socket.on('offer', async ({ offer }: { offer: RTCSessionDescriptionInit }) => {
      console.log('[WebRTC] Offer alındı');

      const stream = localStreamRef.current;
      if (!stream) {
        // Medya henüz hazır değil, offer'ı sakla
        console.log('[WebRTC] Medya yok, offer saklanıyor...');
        pendingOfferRef.current = offer;
        return;
      }

      const pc = createPC(stream, socket);
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      console.log('[WebRTC] Answer gönderiliyor...');
      socket.emit('answer', { roomId, answer });
    });

    // ── HOST: answer geldi ────────────────────────────────────────────────
    socket.on('answer', async ({ answer }: { answer: RTCSessionDescriptionInit }) => {
      console.log('[WebRTC] Answer alındı');
      const pc = pcRef.current;
      if (!pc) return;
      if (pc.signalingState === 'have-local-offer') {
        await pc.setRemoteDescription(new RTCSessionDescription(answer));
      }
    });

    // ── ICE candidate ─────────────────────────────────────────────────────
    socket.on('ice-candidate', async ({ candidate }: { candidate: RTCIceCandidateInit }) => {
      const pc = pcRef.current;
      if (!pc || !candidate) return;
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (e) {
        console.warn('[WebRTC] ICE candidate eklenemedi:', e);
      }
    });

    socket.on('call-ended', () => {
      console.log('[Socket] Görüşme bitti');
      setConnectionState('ended');
      mediaRecorderRef.current?.stop();
      onCallEnded?.();
    });

    socket.on('room-full', () => {
      setError('Bu toplantı odası dolu (maks. 2 kişi).');
    });

    return () => {
      socket.disconnect();
      pcRef.current?.close();
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [roomId, userName, userId]);

  // ── Kontroller ─────────────────────────────────────────────────────────────
  const toggleMute = useCallback(() => {
    localStreamRef.current?.getAudioTracks().forEach((t) => { t.enabled = !t.enabled; });
    setIsMuted((p) => !p);
  }, []);

  const toggleCamera = useCallback(() => {
    localStreamRef.current?.getVideoTracks().forEach((t) => { t.enabled = !t.enabled; });
    setIsCamOff((p) => !p);
  }, []);

  const endCall = useCallback(() => {
    socketRef.current?.emit('end-call', { roomId });
    mediaRecorderRef.current?.stop();
    pcRef.current?.close();
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    setConnectionState('ended');
  }, [roomId]);

  return {
    localStream, remoteStream,
    remoteUserName, connectionState,
    isMuted, isCamOff, recordingBlob, error,
    toggleMute, toggleCamera, endCall,
  };
};
