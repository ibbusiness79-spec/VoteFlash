import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({ cors: { origin: '*' } })
export class RealtimeGateway {
  @WebSocketServer()
  server!: Server;

  @SubscribeMessage('join_event')
  joinEvent(@MessageBody() body: { eventId: string }, @ConnectedSocket() client: Socket) {
    client.join(body.eventId);
    return { joined: body.eventId };
  }

  broadcastToEvent(eventId: string, event: string, payload: unknown) {
    this.server.to(eventId).emit(event, payload);
  }
}
