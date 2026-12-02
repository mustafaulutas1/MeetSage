'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { meetingService } from '@/services/meeting.service';
import { Upload, FileAudio, X, ChevronLeft } from 'lucide-react';

export default function UploadMeetingPage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploadPct, setUploadPct] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);

  const handleFile = (f: File) => {
    const maxMB = 500;
    if (f.size > maxMB * 1024 * 1024) {
      setError(`Dosya boyutu ${maxMB} MB sınırını aşıyor.`);
      return;
    }
    setFile(f);
    setError('');
    // Dosya adından başlık öner
    if (!title) {
      const name = f.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
      setTitle(name.charAt(0).toUpperCase() + name.slice(1));
    }
  };

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, [title]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return setError('Lütfen bir ses veya video dosyası seçin.');
    if (!title.trim()) return setError('Toplantı başlığı zorunludur.');

    setLoading(true);
    setError('');
    try {
      const meeting = await meetingService.upload(title.trim(), description.trim(), file, setUploadPct);
      router.push(`/meetings/${meeting.id}`);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Yükleme başarısız. Lütfen tekrar deneyin.');
      setLoading(false);
      setUploadPct(0);
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-6">
        <ChevronLeft size={16} /> Dashboard
      </Link>

      <h1 className="text-2xl font-bold text-gray-900 mb-1">Toplantı Yükle</h1>
      <p className="text-gray-500 text-sm mb-8">Ses veya video dosyanı yükle, AI toplantını otomatik analiz etsin.</p>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 text-sm flex items-center justify-between">
          {error}
          <button onClick={() => setError('')}><X size={15} /></button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Dosya alanı */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Ses / Video Dosyası</label>
          {!file ? (
            <div
              onDrop={onDrop}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              className={`border-2 border-dashed rounded-xl p-10 text-center transition cursor-pointer ${
                dragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
              }`}
              onClick={() => document.getElementById('fileInput')?.click()}
            >
              <Upload size={32} className="mx-auto text-gray-400 mb-3" />
              <p className="text-sm text-gray-700 font-medium">Dosyayı buraya sürükle veya tıkla</p>
              <p className="text-xs text-gray-400 mt-1">MP3, WAV, MP4, M4A, OGG, WEBM — maks. 500 MB</p>
              <input
                id="fileInput"
                type="file"
                accept="audio/*,video/*"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
              />
            </div>
          ) : (
            <div className="flex items-center gap-4 bg-blue-50 border border-blue-200 rounded-xl px-5 py-4">
              <FileAudio size={28} className="text-blue-600 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-gray-900 truncate">{file.name}</p>
                <p className="text-xs text-gray-500">{formatSize(file.size)}</p>
              </div>
              <button
                type="button"
                onClick={() => { setFile(null); setUploadPct(0); }}
                className="text-gray-400 hover:text-red-500 transition"
              >
                <X size={18} />
              </button>
            </div>
          )}
        </div>

        {/* Başlık */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Toplantı Başlığı</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="ör. Q4 Sprint Planning"
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
          />
        </div>

        {/* Açıklama */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Açıklama <span className="text-gray-400 font-normal">(isteğe bağlı)</span>
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Toplantı hakkında kısa not..."
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition resize-none"
          />
        </div>

        {/* Upload progress */}
        {loading && uploadPct > 0 && uploadPct < 100 && (
          <div>
            <div className="flex justify-between text-xs text-gray-500 mb-1">
              <span>Yükleniyor...</span>
              <span>{uploadPct}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all"
                style={{ width: `${uploadPct}%` }}
              />
            </div>
          </div>
        )}

        {loading && uploadPct === 100 && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 text-sm text-blue-700 flex items-center gap-2">
            <span className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            Dosya yüklendi, transkripsiyon başlatılıyor...
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !file}
          className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium text-sm hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              {uploadPct < 100 ? `Yükleniyor %${uploadPct}` : 'İşleniyor...'}
            </>
          ) : (
            <>
              <Upload size={16} />
              Yükle ve Analiz Et
            </>
          )}
        </button>
      </form>
    </div>
  );
}
