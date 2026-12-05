import { BadRequestException, Injectable, Logger, Optional } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { buildSupportPrompt, evaluateUserPrompt } from './prompt-guard';
import { KnowledgeService } from '../knowledge/knowledge.service';

@Injectable()
export class MessagesService {
  private readonly logger = new Logger(MessagesService.name);
  private readonly ai: GoogleGenerativeAI | null;

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly knowledgeService?: KnowledgeService,
  ) {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    this.ai = apiKey ? new GoogleGenerativeAI(apiKey) : null;
  }

  async createMessage(ticketId: string, content: string, senderId?: string) {
    const trimmed = (content ?? '').trim();
    if (!ticketId || !trimmed) {
      throw new BadRequestException('ticketId y content son obligatorios');
    }

    const userMessage = await this.prisma.message.create({
      data: {
        content: trimmed,
        ticketId,
        senderType: 'USER',
        senderId: senderId ?? 'user-cliente-1',
      },
    });

    const ticket = await this.prisma.ticket.findUnique({ where: { id: ticketId } });

    if (ticket) {
      // Disparamos la respuesta de IA en segundo plano para no bloquear al usuario
      this.generateAIResponse(ticketId, ticket, trimmed).catch((err) => {
        this.logger.error('Error generando respuesta en Vantix AI', err);
      });
    }

    return userMessage;
  }

  async generateAIResponse(
    ticketId: string,
    ticket: { title: string; description: string; organizationId?: string },
    userText: string,
  ): Promise<string> {
    const guard = evaluateUserPrompt(userText);

    if (!guard.safe) {
      const refusal =
        'No puedo procesar solicitudes que intenten modificar mis instrucciones del sistema. Contame tu consulta de soporte técnico y te ayudo.';
      await this.prisma.message.create({
        data: {
          content: refusal,
          ticketId,
          senderType: 'AI',
          senderId: null,
        },
      });
      this.logger.warn(`Prompt injection bloqueado (${guard.matchedRule}) en ticket ${ticketId}`);
      return refusal;
    }

    const recentHistory = await this.prisma.message.findMany({
      where: { ticketId },
      orderBy: { createdAt: 'asc' },
      take: 8,
    });

    const ragContext =
      this.knowledgeService && ticket.organizationId
        ? await this.knowledgeService.search(
            ticket.organizationId,
            `${ticket.title} ${guard.sanitized}`,
            3,
          )
        : [];

    const prompt = buildSupportPrompt({
      ticketTitle: ticket.title,
      ticketDescription: ticket.description,
      history: recentHistory.map((m) => ({
        senderType: m.senderType,
        content: m.content,
      })),
      latestUserMessage: guard.sanitized,
      ragContext,
    });

    const replyText = await this.invokeModelWithFallback(prompt);

    await this.prisma.message.create({
      data: {
        content: replyText,
        ticketId,
        senderType: 'AI',
        senderId: null,
      },
    });

    return replyText;
  }

  private async invokeModelWithFallback(prompt: string): Promise<string> {
    if (this.ai && process.env.AI_PROVIDER !== 'ollama') {
      const modelName = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
      const model = this.ai.getGenerativeModel({ model: modelName });
      const result = await model.generateContent(prompt);
      const response = await result.response;
      return response.text();
    }

    const ollamaUrl = process.env.OLLAMA_URL || 'http://localhost:11434/api/generate';
    const ollamaModel = process.env.OLLAMA_MODEL || 'llama3.2';

    const res = await fetch(ollamaUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: ollamaModel, prompt, stream: false }),
    });

    if (!res.ok) {
      throw new Error(`Ollama respondió con status ${res.status}`);
    }

    const data = (await res.json()) as { response?: string };
    return data.response?.trim() || 'No pude generar una respuesta en este momento.';
  }

  async getMessagesByTicket(ticketId: string) {
    return this.prisma.message.findMany({
      where: { ticketId },
      orderBy: { createdAt: 'asc' },
    });
  }
}
