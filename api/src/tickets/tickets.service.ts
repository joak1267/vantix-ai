import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TicketsService {
  constructor(private prisma: PrismaService) {}

  async createTicket(title: string, description: string) {
    console.log('Creando un nuevo ticket en la base de datos...');
    return this.prisma.ticket.create({
      data: {
        title,
        description,
        organizationId: 'org-principal',
        customerId: 'user-cliente-1',
        status: 'OPEN',
      },
    });
  }

  async getTickets() {
    console.log('Buscando todos los tickets...');
    return this.prisma.ticket.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  // 👇 NUEVO: Método para resolver el ticket
  async resolveTicket(id: string) {
    console.log(`Resolviendo el ticket con ID: ${id}`);
    return this.prisma.ticket.update({
      where: { id: id },
      data: { status: 'RESOLVED' },
    });
  }
  // 👇 Trae un solo ticket por su ID
  async getTicketById(id: string) {
    return this.prisma.ticket.findUnique({
      where: { id: id }
    });
  }
}