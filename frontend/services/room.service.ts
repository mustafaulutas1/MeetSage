import api from '@/lib/api';

export const roomService = {
  async create(): Promise<{ roomId: string; roomUrl: string }> {
    const { data } = await api.post('/rooms');
    return data;
  },
};
