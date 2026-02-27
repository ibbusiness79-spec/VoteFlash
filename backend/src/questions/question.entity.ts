export type QuestionEntity = {
  id: string;
  eventId: string;
  content: string;
  status: 'pending' | 'approved' | 'rejected';
  upvotes: number;
  createdAt: string;
};
