import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { EventsService } from './events.service';

@Controller()
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post('events')
  create(
    @Body()
    body: {
      title: string;
      eventDate: string;
      location: string;
      allowPoll: boolean;
      allowQuestions: boolean;
    },
  ) {
    return this.eventsService.create(body);
  }

  @Get('events')
  findAll() {
    return this.eventsService.findAll();
  }

  @Get('events/:id')
  findOne(@Param('id') id: string) {
    return this.eventsService.findOne(id);
  }

  @Get('events/:id/access')
  accessInfo(@Param('id') id: string) {
    return this.eventsService.getAccessInfo(id);
  }

  @Get('join/:shortCode')
  join(@Param('shortCode') shortCode: string) {
    return this.eventsService.findByShortCode(shortCode);
  }
}
