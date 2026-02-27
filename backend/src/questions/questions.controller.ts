import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { QuestionsService } from './questions.service';

@Controller()
export class QuestionsController {
  constructor(private readonly questionsService: QuestionsService) {}

  @Post('events/:eventId/questions')
  submit(@Param('eventId') eventId: string, @Body() body: { content: string }) {
    return this.questionsService.submit(eventId, body.content);
  }

  @Patch('questions/:id/moderate')
  moderate(@Param('id') id: string, @Body() body: { status: 'approved' | 'rejected' }) {
    return this.questionsService.moderate(id, body.status);
  }

  @Post('questions/:id/upvote')
  upvote(@Param('id') id: string) {
    return this.questionsService.upvote(id);
  }

  @Get('events/:eventId/questions')
  listByEvent(@Param('eventId') eventId: string) {
    return this.questionsService.listByEvent(eventId);
  }
}
