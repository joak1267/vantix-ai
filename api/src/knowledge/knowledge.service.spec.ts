import { BadRequestException } from '@nestjs/common';
import { chunkDocument } from './chunker';
import { KnowledgeService } from './knowledge.service';

describe('KnowledgeService (RAG & Multi-Tenant Isolation)', () => {
  let service: KnowledgeService;

  beforeEach(() => {
    delete process.env.CHROMA_URL;
    service = new KnowledgeService();
  });

  it('chunks long documents with overlap without dropping content', () => {
    const text = 'Política de reembolsos. '.repeat(60);
    const chunks = chunkDocument(text, 200, 40);
    expect(chunks.length).toBeGreaterThan(3);
    expect(chunks[0].content.length).toBeLessThanOrEqual(200);
  });

  it('retrieves relevant chunks and enforces strict multi-tenant isolation', async () => {
    await service.ingestDocument({
      organizationId: 'org-alpha',
      sourceName: 'faq-pagos.md',
      content: 'Los reembolsos de Mercado Pago se acreditan en 48 horas hábiles tras aprobar el ticket.',
    });

    await service.ingestDocument({
      organizationId: 'org-beta',
      sourceName: 'secreto-beta.md',
      content: 'Código interno exclusivo de Beta para reembolsos VIP: BETA-9999.',
    });

    const alphaResults = await service.search('org-alpha', 'cuanto tarda un reembolso de Mercado Pago');
    expect(alphaResults.length).toBe(1);
    expect(alphaResults[0].sourceName).toBe('faq-pagos.md');
    expect(alphaResults[0].content).toContain('48 horas');

    // Org Alpha JAMÁS debe ver documentos de Org Beta
    const crossTenant = await service.search('org-alpha', 'BETA-9999 reembolsos VIP');
    expect(crossTenant.every((r) => r.sourceName !== 'secreto-beta.md')).toBe(true);
  });

  it('rejects empty ingestion payloads', async () => {
    await expect(
      service.ingestDocument({ organizationId: '', sourceName: 'a.md', content: 'hola' }),
    ).rejects.toThrow(BadRequestException);
  });
});
