export type MeetingStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt?: string;
}

export interface Meeting {
  id: string;
  title: string;
  description?: string;
  audioUrl?: string;
  duration?: number;
  status: MeetingStatus;
  createdAt: string;
  updatedAt: string;
  transcript?: Transcript;
  summary?: Summary;
  decisions?: Decision[];
  tasks?: Task[];
  _count?: { tasks: number; decisions: number };
}

export interface Transcript {
  id: string;
  fullText: string;
  language?: string;
  speakers: Speaker[];
}

export interface Speaker {
  id: string;
  speakerLabel: string;
  text: string;
  startTime?: number;
  endTime?: number;
}

export interface Summary {
  id: string;
  shortSummary: string;
  keyPoints: string[];
  problems?: Array<{ problem: string; solution?: string }>;
}

export interface Decision {
  id: string;
  content: string;
  madeBy?: string;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  dueDate?: string;
  assigneeName?: string;
  meetingId: string;
  meeting?: { id: string; title: string };
  assigneeId?: string;
  assignee?: { id: string; name: string };
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}
