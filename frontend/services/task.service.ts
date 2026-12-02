import api from '@/lib/api';
import { Task, TaskStatus } from '@/types';

export const taskService = {
  async getAll(params?: { meetingId?: string; status?: TaskStatus }): Promise<Task[]> {
    const { data } = await api.get('/tasks', { params });
    return data;
  },

  async create(payload: { meetingId: string; title: string; description?: string; dueDate?: string; assigneeName?: string }): Promise<Task> {
    const { data } = await api.post('/tasks', payload);
    return data;
  },

  async update(id: string, updates: Partial<{ title: string; description: string; status: TaskStatus; dueDate: string; assigneeId: string; assigneeName: string }>): Promise<Task> {
    const { data } = await api.put(`/tasks/${id}`, updates);
    return data;
  },

  async delete(id: string) {
    const { data } = await api.delete(`/tasks/${id}`);
    return data;
  },
};
