import api from '@/lib/api';
import { ChatMessage } from '@/types';

export const chatService = {
  async getHistory(meetingId: string): Promise<ChatMessage[]> {
    const { data } = await api.get(`/chat/${meetingId}/history`);
    return data;
  },

  async send(meetingId: string, message: string): Promise<{ message: ChatMessage }> {
    const { data } = await api.post(`/chat/${meetingId}/message`, { message });
    return data;
  },

  async clearHistory(meetingId: string) {
    const { data } = await api.delete(`/chat/${meetingId}/history`);
    return data;
  },
};
