import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

export interface Conversation {
  id: string;
  company_id: string;
  user_id: string;
  title: string;
  model: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: string;
  content: string;
  created_at: string;
}

@Injectable()
export class ConversationsService {
  constructor(private readonly databaseService: DatabaseService) {}

  async createConversation(
    userId: string,
    companyId: string,
    title = 'Nuevo chat',
    model = 'openai',
  ): Promise<Conversation> {
    const rows = await this.databaseService.query<Conversation>(
      `
      INSERT INTO conversations (user_id, company_id, title, model)
      VALUES ($1, $2, $3, $4)
      RETURNING id, company_id, user_id, title, model, created_at, updated_at
      `,
      [userId, companyId, title, model],
    );

    return rows[0];
  }

  async listByUser(userId: string, companyId: string): Promise<Conversation[]> {
    return this.databaseService.query<Conversation>(
      `
      SELECT id, company_id, user_id, title, model, created_at, updated_at
      FROM conversations
      WHERE company_id = $1
        AND user_id = $2
        AND user_deleted_at IS NULL
      ORDER BY updated_at DESC
      `,
      [companyId, userId],
    );
  }

  async findByIdForUser(
    conversationId: string,
    userId: string,
    companyId: string,
  ): Promise<Conversation> {
    const rows = await this.databaseService.query<Conversation>(
      `
      SELECT id, company_id, user_id, title, model, created_at, updated_at
      FROM conversations
      WHERE id = $1
        AND company_id = $2
        AND user_id = $3
        AND user_deleted_at IS NULL
      LIMIT 1
      `,
      [conversationId, companyId, userId],
    );

    if (!rows[0]) {
      throw new NotFoundException('Conversación no encontrada');
    }

    return rows[0];
  }

  async addMessage(
    conversationId: string,
    role: string,
    content: string,
  ): Promise<Message> {
    const rows = await this.databaseService.query<Message>(
      `
      INSERT INTO messages (conversation_id, role, content)
      VALUES ($1, $2, $3)
      RETURNING id, conversation_id, role, content, created_at
      `,
      [conversationId, role, content],
    );

    await this.databaseService.query(
      `
      UPDATE conversations
      SET
        updated_at = NOW(),
        title = CASE
          WHEN $2 = 'user'
            AND title = 'Nuevo chat'
            AND (
              SELECT COUNT(*)
              FROM messages
              WHERE conversation_id = $1
                AND role = 'user'
            ) = 1
          THEN COALESCE(
            LEFT(NULLIF(TRIM(REGEXP_REPLACE($3, '\\s+', ' ', 'g')), ''), 60),
            'Nuevo chat'
          )
          ELSE title
        END
      WHERE id = $1
      `,
      [conversationId, role, content],
    );

    return rows[0];
  }

  async updateTitle(
    conversationId: string,
    userId: string,
    companyId: string,
    title: string,
  ): Promise<Conversation> {
    await this.findByIdForUser(conversationId, userId, companyId);

    const cleanTitle = title.trim().slice(0, 80) || 'Nuevo chat';

    const rows = await this.databaseService.query<Conversation>(
      `
      UPDATE conversations
      SET title = $1, updated_at = NOW()
      WHERE id = $2
        AND company_id = $3
        AND user_id = $4
        AND user_deleted_at IS NULL
      RETURNING id, company_id, user_id, title, model, created_at, updated_at
      `,
      [cleanTitle, conversationId, companyId, userId],
    );

    return rows[0];
  }

  async deleteConversation(
    conversationId: string,
    userId: string,
    companyId: string,
  ): Promise<{ deleted: true }> {
    await this.findByIdForUser(conversationId, userId, companyId);

    await this.databaseService.query(
      `
      UPDATE conversations
      SET user_deleted_at = NOW()
      WHERE id = $1
        AND company_id = $2
        AND user_id = $3
        AND user_deleted_at IS NULL
      `,
      [conversationId, companyId, userId],
    );

    return { deleted: true };
  }

  async listMessages(
    conversationId: string,
    userId: string,
    companyId: string,
  ): Promise<Message[]> {
    await this.findByIdForUser(conversationId, userId, companyId);

    return this.databaseService.query<Message>(
      `
      SELECT id, conversation_id, role, content, created_at
      FROM messages
      WHERE conversation_id = $1
      ORDER BY created_at ASC
      `,
      [conversationId],
    );
  }
}
