'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { taskService } from '@/services/task.service';
import { Task, TaskStatus } from '@/types';
import { CheckCircle2, Clock, Loader2, XCircle, ChevronLeft } from 'lucide-react';

const STATUS_LABELS: Record<TaskStatus, string> = {
  PENDING: 'Bekliyor',
  IN_PROGRESS: 'Devam Ediyor',
  COMPLETED: 'Tamamlandı',
  CANCELLED: 'İptal',
};

const STATUS_COLORS: Record<TaskStatus, string> = {
  PENDING: 'bg-yellow-100 text-yellow-700',
  IN_PROGRESS: 'bg-blue-100 text-blue-700',
  COMPLETED: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-gray-100 text-gray-500',
};

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<TaskStatus | 'ALL'>('ALL');

  const load = () => taskService.getAll().then(setTasks).finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const handleStatus = async (task: Task, status: TaskStatus) => {
    await taskService.update(task.id, { status });
    setTasks((prev) => prev.map((t) => t.id === task.id ? { ...t, status } : t));
  };

  const filtered = filter === 'ALL' ? tasks : tasks.filter((t) => t.status === filter);

  const counts = {
    ALL: tasks.length,
    PENDING: tasks.filter((t) => t.status === 'PENDING').length,
    IN_PROGRESS: tasks.filter((t) => t.status === 'IN_PROGRESS').length,
    COMPLETED: tasks.filter((t) => t.status === 'COMPLETED').length,
    CANCELLED: tasks.filter((t) => t.status === 'CANCELLED').length,
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-6">
        <ChevronLeft size={16} /> Dashboard
      </Link>

      <h1 className="text-2xl font-bold text-gray-900 mb-6">Görevler</h1>

      {/* Filtre tab'ları */}
      <div className="flex gap-2 flex-wrap mb-6">
        {(['ALL', 'PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
              filter === s
                ? 'bg-blue-600 text-white'
                : 'bg-white border border-gray-200 text-gray-600 hover:border-blue-400'
            }`}
          >
            {s === 'ALL' ? 'Tümü' : STATUS_LABELS[s]}{' '}
            <span className="opacity-70">({counts[s]})</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 size={28} className="animate-spin text-gray-400" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
          <CheckCircle2 size={32} className="mx-auto mb-2 text-gray-300" />
          <p className="text-gray-500 text-sm">Görev bulunamadı.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((task) => (
            <div key={task.id} className={`bg-white border border-gray-200 rounded-xl px-5 py-4 ${task.status === 'COMPLETED' ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <TaskIcon status={task.status} />
                    <p className={`font-medium text-sm ${task.status === 'COMPLETED' ? 'line-through text-gray-400' : 'text-gray-900'}`}>
                      {task.title}
                    </p>
                  </div>

                  {task.description && (
                    <p className="text-xs text-gray-500 mt-1 ml-5">{task.description}</p>
                  )}

                  <div className="flex items-center gap-3 mt-2 ml-5">
                    {task.meeting && (
                      <Link
                        href={`/meetings/${task.meeting.id}`}
                        className="text-xs text-blue-600 hover:underline truncate max-w-[200px]"
                      >
                        📅 {task.meeting.title}
                      </Link>
                    )}
                    {task.assigneeName && (
                      <span className="text-xs text-gray-500">👤 {task.assigneeName}</span>
                    )}
                    {task.dueDate && (
                      <span className="text-xs text-gray-400">
                        🗓️ {new Date(task.dueDate).toLocaleDateString('tr-TR')}
                      </span>
                    )}
                  </div>
                </div>

                <select
                  value={task.status}
                  onChange={(e) => handleStatus(task, e.target.value as TaskStatus)}
                  className={`text-xs font-medium px-2.5 py-1 rounded-lg border-0 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer ${STATUS_COLORS[task.status]}`}
                >
                  {(Object.keys(STATUS_LABELS) as TaskStatus[]).map((s) => (
                    <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TaskIcon({ status }: { status: TaskStatus }) {
  if (status === 'COMPLETED') return <CheckCircle2 size={15} className="text-green-500 shrink-0" />;
  if (status === 'IN_PROGRESS') return <Loader2 size={15} className="text-blue-500 animate-spin shrink-0" />;
  if (status === 'CANCELLED') return <XCircle size={15} className="text-gray-400 shrink-0" />;
  return <Clock size={15} className="text-yellow-500 shrink-0" />;
}
