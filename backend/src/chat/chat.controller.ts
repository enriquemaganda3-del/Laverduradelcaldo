import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ChatService } from './chat.service';

interface SendMessageBody {
  conversationId: string;
  message: string;
}

@UseGuards(JwtAuthGuard)
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  async sendMessage(@Req() request: any, @Body() body: SendMessageBody) {
    return this.chatService.sendMessage(
      request.user.sub,
      request.user.company_id,
      request.user.company_slug,
      body.conversationId,
      body.message,
    );
  }
}
