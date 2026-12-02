'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { meetingService } from '@/services/meeting.service';
import { taskService } from '@/services/task.service';
import { useAuth } from '@/context/AuthContext';
import { Meeting, Task } from '@/types';
import { Plus, Clock, CheckCircle2, AlertCircle, Loader2, Search } from 'lucide-react';

export default function DashboardPage() {
  const { user } = useAuth();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    Promise.all([meetingService.getAll(), taskService.getAll()])
      .then(([m, t]) => { setMeetings(m); setTasks(t); })
      .finally(() => setLoading(false));
  }, []);

  const filtered = meetings.filter((m) =>
    m.title.toLowerCase().includes(search.toLowerCase())
  );

  const pending = tasks.filter((t) => t.status === 'PENDING').length;
  const completed = tasks.filter((t) => t.status === 'COMPLETED').length;
  const totalMinutes = meetings.reduce((s, m) => s + (m.duration || 0), 0);

  if (loading) return <PageLoader />;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* Başlık */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Merhaba, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">Toplantılarına genel bakış</p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/meeting-room/new"
            className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition"
          >
            🎥 Canlı Toplantı
          </Link>
          <Link
            href="/meeting-room/join"
            className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition"
          >
            # Koda Katıl
          </Link>
          <Link
            href="/meetings/upload"
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition"
          >
            <Plus size={16} />
            Toplantı Yükle
          </Link>
        </div>
      </div>

      {/* İstatistik kartları */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label="Toplam Toplantı" value={meetings.length} icon="📅" color="blue" />
        <StatCard label="Toplam Süre" value={`${Math.round(totalMinutes / 60)}sa`} icon="⏱️" color="purple" />
        <StatCard label="Bekleyen Görev" value={pending} icon="📌" color="yellow" />
        <StatCard label="Tamamlanan" value={completed} icon="✅" color="green" />
      </div>

      {/* Toplantılar */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-800">Son Toplantılar</h2>
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ara..."
            className="border border-gray-200 rounded-lg pl-8 pr-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-44"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
          <p className="text-4xl mb-3">🎙️</p>
          <p className="text-gray-700 font-medium">Henüz toplantı yüklenmedi</p>
          <p className="text-gray-400 text-sm mt-1">İlk toplantını yüklemek için butona tıkla</p>
          <Link
            href="/meetings/upload"
            className="inline-block mt-4 bg-blue-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition"
          >
            Toplantı Yükle
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((m) => (
            <MeetingRow key={m.id} meeting={m} />
          ))}
        </div>
      )}

      {/* Bekleyen görevler */}
      {tasks.filter((t) => t.status === 'PENDING').length > 0 && (
        <div className="mt-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">Bekleyen Görevler</h2>
            <Link href="/tasks" className="text-blue-600 text-sm hover:underline">Tümünü gör</Link>
          </div>
          <div className="space-y-2">
            {tasks.filter((t) => t.status === 'PENDING').slice(0, 5).map((t) => (
              <TaskRow key={t.id} task={t} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Alt bileşenler ────────────────────────────────────────────────────────────

function StatCard({ label, value, icon, color }: { label: string; value: string | number; icon: string; color: string }) {
  const colors: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-700',
    purple: 'bg-purple-50 text-purple-700',
    yellow: 'bg-yellow-50 text-yellow-700',
    green: 'bg-green-50 text-green-700',
  };
  return (
    <div className={`rounded-xl p-4 ${colors[color]}`}>
      <div className="text-2xl mb-1">{icon}</div>
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-xs mt-0.5 opacity-75">{label}</div>
    </div>
  );
}

function MeetingRow({ meeting }: { meeting: Meeting }) {
  const statusConfig = {
    PENDING:    { label: 'Bekliyor',     class: 'bg-gray-100 text-gray-600',   icon: <Clock size={12} /> },
    PROCESSING: { label: 'İşleniyor',   class: 'bg-blue-100 text-blue-600',   icon: <Loader2 size={12} className="animate-spin" /> },
    COMPLETED:  { label: 'Tamamlandı',  class: 'bg-green-100 text-green-700', icon: <CheckCircle2 size={12} /> },
    FAILED:     { label: 'Hata',        class: 'bg-red-100 text-red-600',     icon: <AlertCircle size={12} /> },
  };
  const s = statusConfig[meeting.status];

  return (
    <Link
      href={`/meetings/${meeting.id}`}
      className="flex items-center justify-between bg-white border border-gray-200 rounded-xl px-5 py-4 hover:border-blue-300 hover:shadow-sm transition"
    >
      <div className="min-w-0">
        <p className="font-medium text-gray-900 truncate">{meeting.title}</p>
        <div className="flex items-center gap-3 mt-0.5">
          <p className="text-xs text-gray-400">
            {new Date(meeting.createdAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
          {meeting.duration && (
            <p className="text-xs text-gray-400">{Math.round(meeting.duration / 60)} dk</p>
          )}
          {meeting._count && (
            <p className="text-xs text-gray-400">{meeting._count.tasks} görev</p>
          )}
        </div>
      </div>
      <span className={`flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full whitespace-nowrap ml-4 ${s.class}`}>
        {s.icon}{s.label}
      </span>
    </Link>
  );
}

function TaskRow({ task }: { task: Task }) {
  return (
    <div className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-gray-800 truncate">{task.title}</p>
        {task.meeting && (
          <p className="text-xs text-gray-400 mt-0.5 truncate">{task.meeting.title}</p>
        )}
      </div>
      {task.dueDate && (
        <p className="text-xs text-gray-400 ml-4 whitespace-nowrap">
          {new Date(task.dueDate).toLocaleDateString('tr-TR')}
        </p>
      )}
    </div>
  );
}

function PageLoader() {
  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="animate-pulse space-y-4">
        <div className="h-8 bg-gray-200 rounded w-48" />
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="h-24 bg-gray-200 rounded-xl" />)}
        </div>
        {[...Array(3)].map((_, i) => <div key={i} className="h-16 bg-gray-200 rounded-xl" />)}
      </div>
    </div>
  );
}
