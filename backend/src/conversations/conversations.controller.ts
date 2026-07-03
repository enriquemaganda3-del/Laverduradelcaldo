import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ConversationsService } from './conversations.service';

interface CreateConversationBody {
  title?: string;
  model?: string;
}

interface AddMessageBody {
  role: string;
  content: string;
}

interface UpdateConversationBody {
  title: string;
}

@UseGuards(JwtAuthGuard)
@Controller('conversations')
export class ConversationsController {
  constructor(private readonly conversationsService: ConversationsService) {}

  @Post()
  async create(@Req() request: any, @Body() body: CreateConversationBody) {
    return this.conversationsService.createConversation(
      request.user.sub,
      request.user.company_id,
      body.title || 'Nuevo chat',
      body.model || 'openai',
    );
  }

  @Get()
  async list(@Req() request: any) {
    return {
      conversations: await this.conversationsService.listByUser(
        request.user.sub,
        request.user.company_id,
      ),
    };
  }

  @Patch(':id')
  async updateTitle(
    @Req() request: any,
    @Param('id') id: string,
    @Body() body: UpdateConversationBody,
  ) {
    return this.conversationsService.updateTitle(
      id,
      request.user.sub,
      request.user.company_id,
      body.title || 'Nuevo chat',
    );
  }

  @Delete(':id')
  async delete(@Req() request: any, @Param('id') id: string) {
    return this.conversationsService.deleteConversation(
      id,
      request.user.sub,
      request.user.company_id,
    );
  }

  @Get(':id/messages')
  async listMessages(@Req() request: any, @Param('id') id: string) {
    return {
      messages: await this.conversationsService.listMessages(
        id,
        request.user.sub,
        request.user.company_id,
      ),
    };
  }

  @Post(':id/messages')
  async addMessage(
    @Req() request: any,
    @Param('id') id: string,
    @Body() body: AddMessageBody,
  ) {
    await this.conversationsService.findByIdForUser(
      id,
      request.user.sub,
      request.user.company_id,
    );

    return this.conversationsService.addMessage(id, body.role, body.content);
  }
}
