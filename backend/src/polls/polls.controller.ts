import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { PollsService } from './polls.service';
import { PollType } from './poll.entity';

@Controller()
export class PollsController {
  constructor(private readonly pollsService: PollsService) {}

  @Post('events/:eventId/polls')
  create(
    @Param('eventId') eventId: string,
    @Body() body: { question: string; type: PollType; options?: string[] },
  ) {
    return this.pollsService.create(eventId, body.question, body.type, body.options);
  }

  @Post('polls/:id/open')
  open(@Param('id') id: string) {
    return this.pollsService.open(id);
  }

  @Post('polls/:id/close')
  close(@Param('id') id: string) {
    return this.pollsService.close(id);
  }

  @Post('polls/:id/vote')
  vote(@Param('id') id: string, @Body() body: { option: string }) {
    return this.pollsService.vote(id, body.option);
  }

  @Get('events/:eventId/polls')
  listByEvent(@Param('eventId') eventId: string) {
    return this.pollsService.listByEvent(eventId);
  }
}
