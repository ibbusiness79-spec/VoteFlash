import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PollType } from './poll.entity';

@Injectable()
export class PollsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(eventId: string, question: string, type: PollType, options?: string[]) {
    const event = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!event) throw new NotFoundException('Event not found');
    if (!event.allowPoll) throw new NotFoundException('Polls are disabled for this event');

    const normalizedOptions = this.resolveOptions(type, options);

    return this.prisma.poll.create({
      data: {
        eventId,
        question,
        type,
        options: {
          create: normalizedOptions.map((label) => ({ label })),
        },
      },
      include: { options: true },
    });
  }

  async open(id: string) {
    await this.ensurePoll(id);
    return this.prisma.poll.update({
      where: { id },
      data: { isOpen: true },
      include: { options: true },
    });
  }

  async close(id: string) {
    await this.ensurePoll(id);
    return this.prisma.poll.update({
      where: { id },
      data: { isOpen: false },
      include: { options: true },
    });
  }

  async vote(id: string, option: string) {
    const poll = await this.ensurePoll(id);
    if (!poll.isOpen) throw new NotFoundException('Poll is closed');

    const target = poll.options.find((o) => o.label === option);
    if (!target) throw new NotFoundException('Invalid option');

    await this.prisma.pollOption.update({
      where: { id: target.id },
      data: { voteCount: { increment: 1 } },
    });

    return this.prisma.poll.findUnique({ where: { id }, include: { options: true } });
  }

  async listByEvent(eventId: string) {
    return this.prisma.poll.findMany({
      where: { eventId },
      include: { options: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  private async ensurePoll(id: string) {
    const poll = await this.prisma.poll.findUnique({ where: { id }, include: { options: true } });
    if (!poll) throw new NotFoundException('Poll not found');
    return poll;
  }

  private resolveOptions(type: PollType, options?: string[]) {
    if (type === 'yes_no') return ['Oui', 'Non'];
    if (type === 'scale_1_5') return ['1', '2', '3', '4', '5'];
    return options?.length ? options : ['Option A', 'Option B'];
  }
}
