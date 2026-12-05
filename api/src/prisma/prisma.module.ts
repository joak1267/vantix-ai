import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Global() // Esto hace que Prisma esté disponible en todo el backend sin tener que importarlo 100 veces
@Module({
  providers: [PrismaService],
  exports: [PrismaService], // Exponemos el servicio
})
export class PrismaModule {}