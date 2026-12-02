'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { meetingService } from '@/services/meeting.service';
import { taskService } from '@/services/task.service';
import { Meeting, Task } from '@/types';
import {
  ChevronLeft, MessageSquare, Trash2, Clock, CheckCircle2,
  Loader2, AlertCircle, FileText, ListChecks, Lightbulb, AlertTriangle,
} from 'lucide-react';

export default function MeetingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [activeTab, setActiveTab] = useState<'summary' | 'transcript' | 'tasks'>('summary');

  const load = () => meetingService.getById(id).then(setMeeting);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [id]);

  // PROCESSING iken 5 saniyede bir durum kontrolü
  useEffect(() => {
    if (meeting?.status !== 'PROCESSING') return;
    const timer = setInterval(async () => {
      const { status } = await meetingService.getStatus(id);
      if (status !== 'PROCESSING') {
        clearInterval(timer);
        load(); // tam veriyi çek
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [meeting?.status, id]);

  const handleDelete = async () => {
    if (!confirm('Bu toplantıyı silmek istediğine emin misin?')) return;
    setDeleting(true);
    await meetingService.delete(id);
    router.push('/dashboard');
  };

  const handleTaskStatus = async (task: Task, status: Task['status']) => {
    await taskService.update(task.id, { status });
    load();
  };

  if (loading) return <PageLoader />;
  if (!meeting) return <div className="p-8 text-red-500">Toplantı bulunamadı.</div>;

  const tabs = [
    { key: 'summary', label: 'Özet & Kararlar', icon: <FileText size={15} /> },
    { key: 'transcript', label: 'Transkripsiyon', icon: <ListChecks size={15} /> },
    { key: 'tasks', label: `Görevler (${meeting.tasks?.length ?? 0})`, icon: <CheckCircle2 size={15} /> },
  ] as const;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Üst bar */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-2">
            <ChevronLeft size={16} /> Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">{meeting.title}</h1>
          <div className="flex items-center gap-4 mt-1">
            <span className="text-sm text-gray-400">
              {new Date(meeting.createdAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
            </span>
            {meeting.duration && (
              <span className="text-sm text-gray-400">{Math.round(meeting.duration / 60)} dakika</span>
            )}
            <StatusBadge status={meeting.status} />
          </div>
        </div>

        <div className="flex items-center gap-2 mt-1">
          {meeting.status === 'COMPLETED' && (
            <Link
              href={`/meetings/${id}/chat`}
              className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition"
            >
              <MessageSquare size={15} />
              Toplantıya Sor
            </Link>
          )}
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition"
            title="Toplantıyı sil"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      {/* İşleniyor banner */}
      {meeting.status === 'PROCESSING' && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-5 py-4 mb-6 flex items-center gap-3">
          <Loader2 size={18} className="text-blue-600 animate-spin shrink-0" />
          <div>
            <p className="text-sm font-medium text-blue-800">Toplantı analiz ediliyor...</p>
            <p className="text-xs text-blue-600 mt-0.5">Ses dosyan Whisper ile transkribe ediliyor, ardından GPT-4o analiz yapacak. Bu birkaç dakika sürebilir.</p>
          </div>
        </div>
      )}

      {meeting.status === 'FAILED' && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-5 py-4 mb-6 flex items-center gap-3">
          <AlertCircle size={18} className="text-red-600 shrink-0" />
          <p className="text-sm text-red-700">Analiz sırasında bir hata oluştu. Lütfen dosyayı tekrar yüklemeyi dene.</p>
        </div>
      )}

      {/* Sekmeler */}
      {meeting.status === 'COMPLETED' && (
        <>
          <div className="flex border-b border-gray-200 mb-6">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition -mb-px ${
                  activeTab === tab.key
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab.icon}{tab.label}
              </button>
            ))}
          </div>

          {/* Özet sekmesi */}
          {activeTab === 'summary' && (
            <div className="space-y-6">
              {meeting.summary && (
                <Section title="📋 Özet">
                  <p className="text-gray-700 leading-relaxed text-sm">{meeting.summary.shortSummary}</p>
                </Section>
              )}

              {meeting.summary?.keyPoints?.length ? (
                <Section title="💡 Önemli Noktalar">
                  <ul className="space-y-2">
                    {meeting.summary.keyPoints.map((kp, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                        <Lightbulb size={15} className="text-yellow-500 mt-0.5 shrink-0" />
                        {kp}
                      </li>
                    ))}
                  </ul>
                </Section>
              ) : null}

              {meeting.decisions?.length ? (
                <Section title="✅ Alınan Kararlar">
                  <div className="space-y-2">
                    {meeting.decisions.map((d) => (
                      <div key={d.id} className="flex items-start gap-3 bg-green-50 rounded-lg px-4 py-3">
                        <CheckCircle2 size={16} className="text-green-600 mt-0.5 shrink-0" />
                        <div>
                          <p className="text-sm text-gray-800">{d.content}</p>
                          {d.madeBy && <p className="text-xs text-gray-400 mt-0.5">{d.madeBy}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </Section>
              ) : null}

              {(meeting.summary?.problems as any[] | undefined)?.length ? (
                <Section title="⚠️ Sorunlar ve Çözümler">
                  <div className="space-y-3">
                    {(meeting.summary?.problems as any[]).map((p, i) => (
                      <div key={i} className="bg-orange-50 rounded-lg px-4 py-3">
                        <div className="flex items-start gap-2">
                          <AlertTriangle size={15} className="text-orange-500 mt-0.5 shrink-0" />
                          <p className="text-sm font-medium text-gray-800">{p.problem}</p>
                        </div>
                        {p.solution && (
                          <p className="text-sm text-green-700 mt-1 ml-5">→ {p.solution}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </Section>
              ) : null}
            </div>
          )}

          {/* Transkripsiyon sekmesi */}
          {activeTab === 'transcript' && (
            <Section title="🎙️ Transkripsiyon">
              {meeting.transcript?.speakers?.length ? (
                <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
                  {meeting.transcript.speakers.map((s) => (
                    <div key={s.id} className="flex gap-3">
                      <div className="shrink-0 mt-0.5">
                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded font-mono">
                          {s.speakerLabel}
                        </span>
                        {s.startTime != null && (
                          <span className="block text-xs text-gray-400 text-center mt-0.5">
                            {formatTime(s.startTime)}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-700 leading-relaxed">{s.text}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500">{meeting.transcript?.fullText}</p>
              )}
            </Section>
          )}

          {/* Görevler sekmesi */}
          {activeTab === 'tasks' && (
            <div>
              {!meeting.tasks?.length ? (
                <div className="text-center py-12 text-gray-400">
                  <CheckCircle2 size={32} className="mx-auto mb-2 opacity-50" />
                  <p className="text-sm">Bu toplantıdan görev çıkarılmadı.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {meeting.tasks.map((task) => (
                    <div key={task.id} className="bg-white border border-gray-200 rounded-xl px-5 py-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <p className={`font-medium text-sm ${task.status === 'COMPLETED' ? 'line-through text-gray-400' : 'text-gray-900'}`}>
                            {task.title}
                          </p>
                          {task.description && (
                            <p className="text-xs text-gray-500 mt-0.5">{task.description}</p>
                          )}
                          <div className="flex items-center gap-3 mt-1.5">
                            {task.assigneeName && (
                              <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded">
                                👤 {task.assigneeName}
                              </span>
                            )}
                            {task.dueDate && (
                              <span className="text-xs text-gray-400">
                                📅 {new Date(task.dueDate).toLocaleDateString('tr-TR')}
                              </span>
                            )}
                          </div>
                        </div>
                        <select
                          value={task.status}
                          onChange={(e) => handleTaskStatus(task, e.target.value as Task['status'])}
                          className="text-xs border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500 shrink-0"
                        >
                          <option value="PENDING">Bekliyor</option>
                          <option value="IN_PROGRESS">Devam Ediyor</option>
                          <option value="COMPLETED">Tamamlandı</option>
                          <option value="CANCELLED">İptal</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ── Yardımcılar ───────────────────────────────────────────────────────────────

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-base font-semibold text-gray-800 mb-3">{title}</h3>
      {children}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; class: string; icon: React.ReactNode }> = {
    PENDING:    { label: 'Bekliyor',    class: 'bg-gray-100 text-gray-600',   icon: <Clock size={11} /> },
    PROCESSING: { label: 'İşleniyor',  class: 'bg-blue-100 text-blue-700',   icon: <Loader2 size={11} className="animate-spin" /> },
    COMPLETED:  { label: 'Tamamlandı', class: 'bg-green-100 text-green-700', icon: <CheckCircle2 size={11} /> },
    FAILED:     { label: 'Hata',       class: 'bg-red-100 text-red-600',     icon: <AlertCircle size={11} /> },
  };
  const s = map[status] ?? map.PENDING;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full ${s.class}`}>
      {s.icon}{s.label}
    </span>
  );
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function PageLoader() {
  return (
    <div className="p-6 max-w-4xl mx-auto animate-pulse space-y-4">
      <div className="h-6 bg-gray-200 rounded w-24" />
      <div className="h-8 bg-gray-200 rounded w-80" />
      <div className="h-4 bg-gray-200 rounded w-48" />
      <div className="h-40 bg-gray-200 rounded-xl mt-6" />
    </div>
  );
}
