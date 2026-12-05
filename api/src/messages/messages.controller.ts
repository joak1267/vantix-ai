import { Controller, Post, Body, Get, Param } from '@nestjs/common';
import { MessagesService } from './messages.service';

@Controller('messages') // La URL base va a ser /messages
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  // Recibe un POST con el texto y a qué ticket pertenece
  @Post()
  async createMessage(@Body() body: { ticketId: string; content: string }) {
    return this.messagesService.createMessage(body.ticketId, body.content);
  }

  // Recibe un GET a /messages/EL-ID-DEL-TICKET para traer el chat
  @Get(':ticketId')
  async getMessages(@Param('ticketId') ticketId: string) {
    return this.messagesService.getMessagesByTicket(ticketId);
  }
}