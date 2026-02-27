import { Injectable, NotFoundException } from '@nestjs/common';
import * as QRCode from 'qrcode';
import { PrismaService } from '../prisma/prisma.service';

type CreateEventInput = {
  title: string;
  eventDate: string;
  location: string;
  allowPoll: boolean;
  allowQuestions: boolean;
};

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateEventInput) {
    const shortCode = await this.generateShortCode();
    return this.prisma.event.create({
      data: {
        title: input.title,
        eventDate: new Date(input.eventDate),
        location: input.location,
        allowPoll: input.allowPoll,
        allowQuestions: input.allowQuestions,
        shortCode,
      },
    });
  }

  async findAll() {
    const events = await this.prisma.event.findMany({ orderBy: { createdAt: 'desc' } });
    return Promise.all(events.map((event) => this.ensureAccessFields(event.id)));
  }

  async findOne(id: string) {
    const event = await this.prisma.event.findUnique({ where: { id } });
    if (!event) throw new NotFoundException('Event not found');
    return this.ensureAccessFields(event.id);
  }

  async findByShortCode(shortCode: string) {
    const event = await this.prisma.event.findUnique({ where: { shortCode } });
    if (!event) throw new NotFoundException('Event not found');
    return this.ensureAccessFields(event.id);
  }

  async getAccessInfo(id: string) {
    const event = await this.ensureAccessFields(id);
    const appUrl = process.env.FRONTEND_PUBLIC_URL ?? 'http://localhost:5173';
    const joinUrl = `${appUrl.replace(/\/$/, '')}/join/${event.shortCode}`;
    const qrCodeDataUrl = await QRCode.toDataURL(joinUrl, { width: 256, margin: 1 });
    return {
      eventId: event.id,
      shortCode: event.shortCode,
      joinUrl,
      qrCodeDataUrl,
    };
  }

  private async ensureAccessFields(id: string) {
    const event = await this.prisma.event.findUnique({ where: { id } });
    if (!event) throw new NotFoundException('Event not found');

    const nextDate = event.eventDate ?? event.createdAt;
    const nextLocation = event.location ?? 'Lieu a definir';
    const nextShortCode = event.shortCode ?? (await this.generateShortCode());

    if (event.eventDate && event.location && event.shortCode) {
      return event;
    }

    return this.prisma.event.update({
      where: { id: event.id },
      data: {
        eventDate: nextDate,
        location: nextLocation,
        shortCode: nextShortCode,
      },
    });
  }

  private async generateShortCode() {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const code = this.randomCode(6);
      const exists = await this.prisma.event.findUnique({ where: { shortCode: code } });
      if (!exists) return code;
    }
    throw new Error('Unable to generate unique short code');
  }

  private randomCode(length: number) {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let result = '';
    for (let i = 0; i < length; i += 1) {
      result += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    return result;
  }
}
