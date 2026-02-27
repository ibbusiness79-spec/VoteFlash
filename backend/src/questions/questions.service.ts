import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class QuestionsService {
  constructor(private readonly prisma: PrismaService) {}

  async submit(eventId: string, content: string) {
    const event = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!event) throw new NotFoundException('Event not found');
    if (!event.allowQuestions) throw new NotFoundException('Anonymous questions are disabled for this event');

    return this.prisma.question.create({
      data: {
        eventId,
        content,
      },
    });
  }

  async moderate(id: string, status: 'approved' | 'rejected') {
    await this.ensureQuestion(id);
    return this.prisma.question.update({ where: { id }, data: { status } });
  }

  async upvote(id: string) {
    await this.ensureQuestion(id);
    return this.prisma.question.update({
      where: { id },
      data: { upvotes: { increment: 1 } },
    });
  }

  async listByEvent(eventId: string) {
    return this.prisma.question.findMany({
      where: { eventId },
      orderBy: [{ upvotes: 'desc' }, { createdAt: 'desc' }],
    });
  }

  private async ensureQuestion(id: string) {
    const q = await this.prisma.question.findUnique({ where: { id } });
    if (!q) throw new NotFoundException('Question not found');
    return q;
  }
}
