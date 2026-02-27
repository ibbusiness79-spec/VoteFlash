import { Body, Controller, Post } from '@nestjs/common';

@Controller('auth')
export class AuthController {
  @Post('login')
  login(@Body() body: { email: string; password: string }) {
    return {
      accessToken: 'dev-token',
      user: { id: 'org-1', email: body.email, role: 'organizer' },
    };
  }
}
