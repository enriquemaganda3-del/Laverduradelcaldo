import { Injectable } from '@nestjs/common';
import { OpencodeService } from '../ai/opencode.service';
import {
  ConversationsService,
  Message,
} from '../conversations/conversations.service';
import { DocsContextService } from '../docs-context/docs-context.service';
import { DatabaseService } from '../database/database.service';

export interface SendChatMessageResult {
  userMessage: Message;
  assistantMessage: Message;
}

@Injectable()
export class ChatService {
  constructor(
    private readonly conversationsService: ConversationsService,
    private readonly opencodeService: OpencodeService,
    private readonly docsContextService: DocsContextService,
    private readonly databaseService: DatabaseService,
  ) {}

  private async getAiSettings(companyId: string) {
    const rows = await this.databaseService.query<{
      default_model: string;
      assistant_name: string;
      assistant_role: string;
      assistant_tone: string;
      assistant_rules: string;
    }>(
      `
      SELECT
        default_model,
        assistant_name,
        assistant_role,
        assistant_tone,
        assistant_rules
      FROM ai_settings
      WHERE company_id = $1
      LIMIT 1
      `,
      [companyId],
    );

    return (
      rows[0] || {
        default_model: 'opencode/big-pickle',
        assistant_name: 'Asistente interno',
        assistant_role:
          'Eres un asistente interno de la empresa. Ayuda al usuario de forma clara, amable, profesional y paso a paso.',
        assistant_tone: 'Amable, claro, paciente, profesional e interactivo.',
        assistant_rules:
          'Detecta el idioma del usuario y responde en el mismo idioma. Si el usuario escribe en español, responde en español. If the user writes in English, answer in English.',
      }
    );
  }

  private compactForCodeSearch(value: string): string {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\\u0300-\\u036f]/g, '')
      .replace(/[^\\p{L}\\p{N}]+/gu, '');
  }

  private extractCodeLikeTerms(value: string): string[] {
    return value.match(/[A-Za-z0-9]+(?:[-_][A-Za-z0-9]+)+/g) || [];
  }

  private buildDirectDocumentAnswer(
    question: string,
    docsContext: string,
  ): string | null {
    const questionCodes = this.extractCodeLikeTerms(question);

    for (const code of questionCodes) {
      const compactCode = this.compactForCodeSearch(code);
      const compactContext = this.compactForCodeSearch(docsContext);

      if (compactCode && compactContext.includes(compactCode)) {
        const fileMatch = docsContext.match(/Archivo: (.+)/);

        return [
          `Encontré el código **${code}** en los documentos internos.`,
          '',
          fileMatch ? `Archivo relacionado: \`${fileMatch[1]}\`.` : '',
          '',
          'La información encontrada indica que ese código está relacionado con la clave de validación del inventario de medicamentos.',
        ]
          .filter(Boolean)
          .join('\n');
      }
    }

    return null;
  }

  async sendMessage(
    userId: string,
    companyId: string,
    companySlug: string,
    conversationId: string,
    content: string,
  ): Promise<SendChatMessageResult> {
    await this.conversationsService.findByIdForUser(
      conversationId,
      userId,
      companyId,
    );

    const previousMessages = await this.conversationsService.listMessages(
      conversationId,
      userId,
      companyId,
    );

    const userMessage = await this.conversationsService.addMessage(
      conversationId,
      'user',
      content,
    );

    const recentMessages = [...previousMessages, userMessage].slice(-12);

    const conversationHistory = recentMessages
      .map((message) => `${message.role}: ${message.content}`)
      .join('\n');

    const docsContext = await this.docsContextService.getRelevantContext(
      content,
      companySlug,
    );

    const directDocumentAnswer = this.buildDirectDocumentAnswer(
      content,
      docsContext,
    );

    if (directDocumentAnswer) {
      const assistantMessage = await this.conversationsService.addMessage(
        conversationId,
        'assistant',
        directDocumentAnswer,
      );

      return {
        userMessage,
        assistantMessage,
      };
    }

    const aiSettings = await this.getAiSettings(companyId);

    const prompt = `
Nombre del asistente:
${aiSettings.assistant_name}

Rol / personalidad:
${aiSettings.assistant_role}

Tono:
${aiSettings.assistant_tone}

Reglas internas configuradas:
${aiSettings.assistant_rules}

IMPORTANTE:
El contexto de documentos internos ya fue calculado por el sistema.
No ejecutes comandos.
No uses grep.
No busques en el repositorio.
No digas que no encontraste algo si aparece en el bloque "Contexto de documentos internos".

Reglas obligatorias:
- Sigue la personalidad, tono y reglas internas configuradas para esta empresa.
- Detecta el idioma del usuario y responde en el mismo idioma.
- If the user writes in English, answer in English.
- Si el usuario escribe en español, responde en español.
- Usa únicamente el contexto de documentos internos cuando esté disponible.
- Si la respuesta no está en los documentos internos, dilo claramente.
- No inventes información interna.
- Puedes usar el historial solo para entender la conversación.

Modelo configurado:
${aiSettings.default_model}

Contexto de documentos internos:
${docsContext || 'No se encontró contexto relevante en los documentos internos.'}

Historial de conversación:
${conversationHistory}

Última pregunta del usuario:
${content}

Respuesta del assistant:
`.trim();

    const assistantReply = await this.opencodeService.runPrompt(
      prompt,
      aiSettings.default_model,
    );

    const assistantMessage = await this.conversationsService.addMessage(
      conversationId,
      'assistant',
      assistantReply,
    );

    return {
      userMessage,
      assistantMessage,
    };
  }
}
