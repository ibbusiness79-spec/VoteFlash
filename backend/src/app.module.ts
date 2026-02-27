import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { EventsModule } from './events/events.module';
import { PollsModule } from './polls/polls.module';
import { QuestionsModule } from './questions/questions.module';
import { PrismaModule } from './prisma/prisma.module';
import { RealtimeGateway } from './realtime/realtime.gateway';

@Module({
  imports: [PrismaModule, AuthModule, EventsModule, PollsModule, QuestionsModule],
  providers: [RealtimeGateway],
})
export class AppModule {}
