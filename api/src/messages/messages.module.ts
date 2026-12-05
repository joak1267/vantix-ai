import { Module } from '@nestjs/common';
import { MessagesService } from './messages.service';
import { MessagesController } from './messages.controller';
import { PrismaService } from '../prisma/prisma.service'; // Importamos Prisma

@Module({
  controllers: [MessagesController],
  providers: [MessagesService, PrismaService], // Lo agregamos acá
})
export class MessagesModule {}