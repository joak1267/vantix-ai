import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { chunkDocument, computeTokenSimilarity } from './chunker';

export interface StoredKnowledgeChunk {
  id: string;
  organizationId: string;
  sourceName: string;
  chunkIndex: number;
  content: string;
  createdAt: string;
}

export interface RetrievedKnowledgeChunk {
  sourceName: string;
  chunkIndex: number;
  content: string;
  score: number;
}

@Injectable()
export class KnowledgeService {
  private readonly logger = new Logger(KnowledgeService.name);
  private readonly memoryStore = new Map<string, StoredKnowledgeChunk[]>();

  async ingestDocument(params: {
    organizationId: string;
    sourceName: string;
    content: string;
  }): Promise<{ indexedChunks: number; sourceName: string; chromaSynced: boolean }> {
    const orgId = (params.organizationId ?? '').trim();
    const sourceName = (params.sourceName ?? '').trim();
    const content = (params.content ?? '').trim();

    if (!orgId || !sourceName || !content) {
      throw new BadRequestException('organizationId, sourceName y content son obligatorios.');
    }

    const chunks = chunkDocument(content);
    const now = new Date().toISOString();
    const stored: StoredKnowledgeChunk[] = chunks.map((c) => ({
      id: `${orgId}:${sourceName}:${c.index}`,
      organizationId: orgId,
      sourceName,
      chunkIndex: c.index,
      content: c.content,
      createdAt: now,
    }));

    const existing = this.memoryStore.get(orgId) ?? [];
    const filtered = existing.filter((item) => item.sourceName !== sourceName);
    this.memoryStore.set(orgId, [...filtered, ...stored]);

    const chromaSynced = await this.trySyncChroma(orgId, stored);

    return {
      indexedChunks: stored.length,
      sourceName,
      chromaSynced,
    };
  }

  async search(
    organizationId: string,
    query: string,
    topK = 3,
  ): Promise<RetrievedKnowledgeChunk[]> {
    const orgId = (organizationId ?? '').trim();
    const q = (query ?? '').trim();
    if (!orgId || !q) return [];

    // Aislamiento estricto por tenant (organizationId)
    const orgChunks = this.memoryStore.get(orgId) ?? [];
    if (orgChunks.length === 0) return [];

    const scored = orgChunks
      .map((chunk) => ({
        sourceName: chunk.sourceName,
        chunkIndex: chunk.chunkIndex,
        content: chunk.content,
        score: computeTokenSimilarity(q, `${chunk.sourceName} ${chunk.content}`),
      }))
      .filter((item) => item.score > 0.05)
      .sort((a, b) => b.score - a.score)
      .slice(0, Math.max(1, topK));

    return scored;
  }

  private async trySyncChroma(
    organizationId: string,
    chunks: StoredKnowledgeChunk[],
  ): Promise<boolean> {
    const chromaUrl = process.env.CHROMA_URL?.trim();
    if (!chromaUrl) return false;

    try {
      const collectionName = `vantix_${organizationId.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
      const colRes = await fetch(`${chromaUrl}/api/v1/collections`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: collectionName, get_or_create: true }),
      });
      if (!colRes.ok) return false;
      const col = (await colRes.json()) as { id?: string };
      if (!col.id) return false;

      const upsertRes = await fetch(`${chromaUrl}/api/v1/collections/${col.id}/upsert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ids: chunks.map((c) => c.id),
          documents: chunks.map((c) => c.content),
          metadatas: chunks.map((c) => ({
            organizationId: c.organizationId,
            sourceName: c.sourceName,
            chunkIndex: c.chunkIndex,
          })),
        }),
      });
      return upsertRes.ok;
    } catch (err) {
      this.logger.warn(`ChromaDB no disponible (${chromaUrl}), usando índice local en memoria.`);
      return false;
    }
  }
}
