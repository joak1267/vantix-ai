export interface TextChunk {
  index: number;
  content: string;
}

const STOPWORDS = new Set([
  'de', 'la', 'que', 'el', 'en', 'y', 'a', 'los', 'del', 'se', 'las', 'por', 'un', 'para',
  'con', 'no', 'una', 'su', 'al', 'lo', 'como', 'mas', 'pero', 'sus', 'le', 'ya', 'o',
  'the', 'is', 'at', 'which', 'on', 'and', 'to', 'of', 'in', 'for', 'with',
]);

export function chunkDocument(rawText: string, maxChars = 600, overlap = 100): TextChunk[] {
  const normalized = (rawText ?? '').replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  if (normalized.length <= maxChars) {
    return [{ index: 0, content: normalized }];
  }

  const chunks: TextChunk[] = [];
  let start = 0;
  let index = 0;
  const safeOverlap = Math.min(overlap, Math.floor(maxChars / 2));

  while (start < normalized.length) {
    let end = Math.min(start + maxChars, normalized.length);

    if (end < normalized.length) {
      // Intentar cortar en salto de línea o espacio para no partir palabras
      const lastBreak = Math.max(
        normalized.lastIndexOf('\n', end),
        normalized.lastIndexOf('. ', end),
        normalized.lastIndexOf(' ', end),
      );
      if (lastBreak > start + Math.floor(maxChars * 0.5)) {
        end = lastBreak + 1;
      }
    }

    const slice = normalized.slice(start, end).trim();
    if (slice) {
      chunks.push({ index, content: slice });
      index++;
    }

    if (end >= normalized.length) break;
    start = Math.max(end - safeOverlap, start + 1);
  }

  return chunks;
}

export function tokenize(text: string): string[] {
  return (text ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
}

/**
 * Calcula similitud coseno TF normalizada entre una consulta y un fragmento de texto.
 */
export function computeTokenSimilarity(query: string, documentText: string): number {
  const qTokens = tokenize(query);
  const dTokens = tokenize(documentText);
  if (qTokens.length === 0 || dTokens.length === 0) return 0;

  const qFreq = new Map<string, number>();
  for (const t of qTokens) qFreq.set(t, (qFreq.get(t) ?? 0) + 1);

  const dFreq = new Map<string, number>();
  for (const t of dTokens) dFreq.set(t, (dFreq.get(t) ?? 0) + 1);

  let dot = 0;
  let qNorm = 0;
  let dNorm = 0;

  for (const [term, count] of qFreq.entries()) {
    qNorm += count * count;
    const dCount = dFreq.get(term);
    if (dCount) dot += count * dCount;
  }
  for (const count of dFreq.values()) {
    dNorm += count * count;
  }

  if (qNorm === 0 || dNorm === 0) return 0;
  return dot / (Math.sqrt(qNorm) * Math.sqrt(dNorm));
}
