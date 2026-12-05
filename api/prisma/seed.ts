import * as dotenv from 'dotenv';
dotenv.config();

import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Iniciando el sembrado de datos en Vantix AI...');

  const org = await prisma.organization.upsert({
    where: { id: 'org-principal' },
    update: {},
    create: {
      id: 'org-principal',
      name: 'Tech Corp',
    },
  });

  await prisma.user.upsert({
    where: { email: 'test@cliente.com' },
    update: {},
    create: {
      id: 'user-cliente-1',
      email: 'test@cliente.com',
      name: 'Juan Soporte',
      organizationId: org.id,
      role: 'CUSTOMER',
    },
  });

  console.log('✅ Datos de prueba creados con éxito');
}

main()
  .catch((e) => {
    console.error('❌ Error en el seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });