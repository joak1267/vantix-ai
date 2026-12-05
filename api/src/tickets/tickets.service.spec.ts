import { Test, TestingModule } from '@nestjs/testing';
import { TicketsService } from './tickets.service';
import { PrismaService } from '../prisma/prisma.service';

describe('TicketsService', () => {
  let service: TicketsService;
  const prismaMock = {
    ticket: {
      create: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TicketsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<TicketsService>(TicketsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('creates an OPEN ticket via Prisma', async () => {
    prismaMock.ticket.create.mockResolvedValue({ id: 't-1', status: 'OPEN' });
    const result = await service.createTicket('Bug', 'Detalle');
    expect(result.status).toBe('OPEN');
    expect(prismaMock.ticket.create).toHaveBeenCalledTimes(1);
  });
});
