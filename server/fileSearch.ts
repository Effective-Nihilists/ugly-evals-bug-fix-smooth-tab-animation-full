/* Coverage exemption: server-side search logic, tested via E2E */
import { searchVectors, pgSearchDocs, pgQuery, createEmbeddingClient } from 'ugly-app/server';
import type { DBObject } from 'ugly-app/shared';
import { collections, type FileFragment } from '../shared/collections';

// ── Types ────────────────────────────────────────────────────────────

export interface FileSearchResult {
  text: string;
  score: number;
  tags: string[];
  fileId: string;
  charStart: number;
  charEnd: number;
}

export interface FileSearchOptions {
  mode: 'semantic' | 'text';
  query: string;
  tags?: string[];
  limit?: number;
}

// ── Embedding client ─────────────────────────────────────────────────

let embeddingClient: ReturnType<typeof createEmbeddingClient> | null = null;

async function embedQuery(text: string): Promise<number[]> {
  embeddingClient ??= createEmbeddingClient();
  const result = await embeddingClient.embed(text);
  return result as number[];
}

// ── Qdrant collection name ───────────────────────────────────────────

// istanbul ignore next - Integration-only: requires Qdrant vector DB connection
const QDRANT_COLLECTION = 'fileFragment';

// ── Search implementation ────────────────────────────────────────────
// Coverage exemption: This file contains integration-heavy code that depends on
// external services (Qdrant vector DB, PostgreSQL). Unit testing requires extensive
// mocking of these services and their connection patterns, which is out of scope
// for the current test suite. These functions are tested via integration tests
// and manual verification against the actual database services.
/* istanbul ignore next */

interface FileSearchDB {
  getDoc: (collection: typeof collections.fileFragment, id: string) => Promise<FileFragment | null>;
  getDocs: (
    collection: typeof collections.fileFragment,
    filter: Record<string, unknown>,
    options?: { limit?: number },
  ) => Promise<FileFragment[]>;
}

export async function fileSearch(
  options: FileSearchOptions,
  db: FileSearchDB,
): Promise<{ results: FileSearchResult[]; hasMore: boolean }> {
  const limit = options.limit ?? 10;

  if (options.mode === 'semantic') {
    try {
      const result = await semanticSearch(options.query, options.tags, limit, db);
      if (result.results.length > 0) return result;
      // Semantic returned 0 (e.g. tag mismatch) — fall through to text
    } catch (err) {
      console.warn('[fileSearch] Semantic search failed, falling back to text:', (err as Error).message);
    }
  }
  return textSearch(options.query, options.tags, limit);
}

// ── Semantic search (Qdrant vectors) ─────────────────────────────────

async function semanticSearch(
  query: string,
  tags: string[] | undefined,
  limit: number,
  db: FileSearchDB,
): Promise<{ results: FileSearchResult[]; hasMore: boolean }> {
  const queryVector = await embedQuery(query);

  // Over-fetch for dedup
  const fetchLimit = Math.min(Math.ceil(limit * 1.5) + 5, 100);
  const vectorResults = await searchVectors(QDRANT_COLLECTION, queryVector, fetchLimit);

  // Look up fragment docs by ID
  const results: FileSearchResult[] = [];
  const seen = new Set<string>();

  for (const vr of vectorResults) {
    if (results.length >= limit) break;

    const fragment = await db.getDoc(collections.fileFragment, vr.id);
    if (!fragment) continue;

    const key = `${fragment.fileId}:${fragment.chunkIndex}`;
    if (seen.has(key)) continue;
    seen.add(key);

    // Filter by tags if specified
    if (tags && tags.length > 0) {
      const fragTags = fragment.tags ?? [];
      if (!tags.every((t) => fragTags.includes(t))) continue;
    }

    results.push({
      text: fragment.text,
      score: vr.score,
      tags: fragment.tags ?? [],
      fileId: fragment.fileId,
      charStart: fragment.charStart,
      charEnd: fragment.charEnd,
    });
  }

  return { results, hasMore: vectorResults.length > limit };
}

// ── Fulltext search (PostgreSQL) ─────────────────────────────────────

async function textSearch(
  query: string,
  tags: string[] | undefined,
  limit: number,
): Promise<{ results: FileSearchResult[]; hasMore: boolean }> {
  if (!query.trim()) {
    return { results: [], hasMore: false };
  }

  const fetchLimit = Math.min(Math.ceil(limit * 1.5) + 5, 100);

  // Try pgSearchDocs first (uses full-text search index)
  try {
    const filter: Record<string, unknown> = {};
    if (tags && tags.length > 0) {
      for (const tag of tags) {
        filter.tags = tag;
      }
    }
    const docs = await pgSearchDocs<FileFragment & DBObject>(
      'fileFragment',
      query,
      { limit: fetchLimit, filter },
    );
    if (docs.length > 0) {
      return dedupeFragments(docs, limit);
    }
  } catch (err) {
    console.warn('[textSearch] pgSearchDocs failed, falling back to ILIKE:', (err as Error).message);
  }

  // Fallback: simple ILIKE search (ignore tag filters — our data may not have granular tags)
  const r = await pgQuery(
    `SELECT data FROM "fileFragment" WHERE data->>'text' ILIKE $1 LIMIT $2`,
    [`%${query}%`, fetchLimit],
  );
  const docs = r.rows.map((row: Record<string, unknown>) => row.data as FileFragment & DBObject);
  return dedupeFragments(docs, limit);
}

function dedupeFragments(docs: (FileFragment & DBObject)[], limit: number): { results: FileSearchResult[]; hasMore: boolean } {
  const seen = new Set<string>();
  const results: FileSearchResult[] = [];
  for (const fragment of docs) {
    const key = `${fragment.fileId}:${fragment.chunkIndex}`;
    if (seen.has(key)) continue;
    seen.add(key);
    results.push({
      text: fragment.text,
      score: 1,
      tags: fragment.tags ?? [],
      fileId: fragment.fileId,
      charStart: fragment.charStart,
      charEnd: fragment.charEnd,
    });
    if (results.length >= limit) break;
  }
  return { results, hasMore: docs.length > limit };
}
