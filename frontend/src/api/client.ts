export type EventDto = {
  id: string;
  title: string;
  eventDate: string;
  location: string;
  allowPoll: boolean;
  allowQuestions: boolean;
  shortCode: string;
  isLive: boolean;
  createdAt: string;
};

export type EventAccessDto = {
  eventId: string;
  shortCode: string;
  joinUrl: string;
  qrCodeDataUrl: string;
};

export type PollOptionDto = {
  id: string;
  label: string;
  voteCount: number;
};

export type PollDto = {
  id: string;
  eventId: string;
  question: string;
  type: 'yes_no' | 'multi' | 'scale_1_5';
  isOpen: boolean;
  createdAt: string;
  options: PollOptionDto[];
};

export type QuestionDto = {
  id: string;
  eventId: string;
  content: string;
  status: 'pending' | 'approved' | 'rejected';
  upvotes: number;
  createdAt: string;
};

const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `HTTP ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export const api = {
  getEvents: () => http<EventDto[]>('/events'),
  getEvent: (id: string) => http<EventDto>(`/events/${id}`),
  createEvent: (payload: {
    title: string;
    eventDate: string;
    location: string;
    allowPoll: boolean;
    allowQuestions: boolean;
  }) =>
    http<EventDto>('/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getEventAccess: (id: string) => http<EventAccessDto>(`/events/${id}/access`),
  resolveShortCode: (shortCode: string) => http<EventDto>(`/join/${shortCode}`),

  getPolls: (eventId: string) => http<PollDto[]>(`/events/${eventId}/polls`),
  createPoll: (eventId: string, question: string, type: PollDto['type'], options?: string[]) =>
    http<PollDto>(`/events/${eventId}/polls`, {
      method: 'POST',
      body: JSON.stringify({ question, type, options }),
    }),
  openPoll: (id: string) => http<PollDto>(`/polls/${id}/open`, { method: 'POST' }),
  closePoll: (id: string) => http<PollDto>(`/polls/${id}/close`, { method: 'POST' }),
  votePoll: (id: string, option: string) =>
    http<PollDto>(`/polls/${id}/vote`, {
      method: 'POST',
      body: JSON.stringify({ option }),
    }),

  getQuestions: (eventId: string) => http<QuestionDto[]>(`/events/${eventId}/questions`),
  submitQuestion: (eventId: string, content: string) =>
    http<QuestionDto>(`/events/${eventId}/questions`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),
  upvoteQuestion: (id: string) => http<QuestionDto>(`/questions/${id}/upvote`, { method: 'POST' }),
  moderateQuestion: (id: string, status: 'approved' | 'rejected') =>
    http<QuestionDto>(`/questions/${id}/moderate`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};
