import { Controller, Post, Body, Get, Patch, Param } from '@nestjs/common';
import { TicketsService } from './tickets.service';

@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Post()
  async createTicket(@Body() body: { title: string; description: string }) {
    return this.ticketsService.createTicket(body.title, body.description);
  }

  @Get()
  async getTickets() {
    return this.ticketsService.getTickets();
  }

  // 👇 NUEVO: Endpoint para recibir la orden de actualización
  @Patch(':id/resolve')
  async resolveTicket(@Param('id') id: string) {
    return this.ticketsService.resolveTicket(id);
  }

  // 👇 Escucha GET en /tickets/:id
  @Get(':id')
  async getTicketById(@Param('id') id: string) {
    return this.ticketsService.getTicketById(id);
  }
}