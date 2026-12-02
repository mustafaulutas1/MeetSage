import api from '@/lib/api';
import { Meeting } from '@/types';

export const meetingService = {
  async getAll(search?: string): Promise<Meeting[]> {
    const { data } = await api.get('/meetings', { params: search ? { search } : undefined });
    return data;
  },

  async getById(id: string): Promise<Meeting> {
    const { data } = await api.get(`/meetings/${id}`);
    return data;
  },

  async getStatus(id: string): Promise<{ id: string; status: string; updatedAt: string }> {
    const { data } = await api.get(`/meetings/${id}/status`);
    return data;
  },

  async upload(
    title: string,
    description: string,
    file: File,
    onProgress?: (pct: number) => void
  ): Promise<Meeting> {
    const form = new FormData();
    form.append('title', title);
    if (description) form.append('description', description);
    form.append('file', file);

    const { data } = await api.post('/meetings', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        if (onProgress && e.total) {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      },
    });
    return data;
  },

  async delete(id: string) {
    const { data } = await api.delete(`/meetings/${id}`);
    return data;
  },
};
