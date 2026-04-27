/**
 * Bahai Text Ingestion Runner
 *
 * Downloads, parses, and uploads Bahai sacred texts into the database.
 * Connects to the data proxy through the ugly-app dev tunnel.
 *
 * Usage:
 *   npx tsx scripts/ingest.ts                  # Full pipeline: download + process + upload + embed
 *   npx tsx scripts/ingest.ts --download-only  # Just download raw files
 *   npx tsx scripts/ingest.ts --upload-only    # Just upload processed files to DB
 *   npx tsx scripts/ingest.ts --embed-only     # Just create embeddings for uploaded files
 *   npx tsx scripts/ingest.ts --source bahaiwritings  # Only process a specific source
 */

import fs from 'fs';
import path from 'path';
import { initDataProxy, pgQuery, createTypedDB } from 'ugly-app/server';
import { collections, type File, type FileFragment } from '../shared/collections';
import { bahaiTextIdToFileId } from '../shared/bahai/BahaiText';

// ── Data proxy connection ────────────────────────────────────────────

async function connectDB() {
  const configPath = path.resolve('.uglyapp');
  if (!fs.existsSync(configPath)) {
    throw new Error('.uglyapp config not found — run "npm run dev -- --local" first');
  }
  const config = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as {
    localToken?: string;
    uglyBotToken?: string;
  };
  const projectToken = config.localToken ?? config.uglyBotToken;
  if (!projectToken) {
    throw new Error('No token in .uglyapp — run "npm run dev -- --local" first');
  }

  // If DATA_PROXY_URL is set directly, use it
  if (process.env['DATA_PROXY_URL'] && process.env['DATA_PROXY_TOKEN']) {
    await initDataProxy(process.env['DATA_PROXY_URL'], process.env['DATA_PROXY_TOKEN']);
    console.log('[Ingest] Connected to data proxy (from env)');
    return createTypedDB(collections);
  }

  // Request a data proxy token from ugly.bot (same as "npm run dev" does)
  const uglyBotUrl = process.env['UGLY_BOT_URL'] ?? 'http://localhost:3000';
  await reconnectProxy(uglyBotUrl, projectToken);
  console.log('[Ingest] Connected to data proxy via', uglyBotUrl);
  return createTypedDB(collections);
}

async function reconnectProxy(uglyBotUrl: string, projectToken: string) {
  const res = await fetch(`${uglyBotUrl}/_data/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${projectToken}`,
    },
  });
  if (!res.ok) {
    throw new Error(`Failed to get data proxy token from ${uglyBotUrl}: ${res.status} ${await res.text()}`);
  }
  const data = (await res.json()) as { url: string; token: string };
  await initDataProxy(data.url, data.token);
}

/** Run a query with automatic reconnect on failure */
async function queryWithRetry(sql: string, params: unknown[]): Promise<ReturnType<typeof pgQuery>> {
  try {
    return await pgQuery(sql, params);
  } catch (err) {
    const msg = (err as Error).message;
    if (msg.includes('Not connected') || msg.includes('Connection closed')) {
      console.log('[Ingest] Reconnecting to data proxy...');
      const configPath = path.resolve('.uglyapp');
      const config = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as { localToken?: string; uglyBotToken?: string };
      const uglyBotUrl = process.env['UGLY_BOT_URL'] ?? 'http://localhost:3000';
      await reconnectProxy(uglyBotUrl, config.localToken ?? config.uglyBotToken ?? '');
      return await pgQuery(sql, params);
    }
    throw err;
  }
}

// ── Upload processed files ──────────────────────────────────────────

const PROCESSED_DIR = path.join(process.cwd(), 'data', 'bahai', 'processed');
const BAHAI_BOT_ID = 'bahai-text-bot';

async function uploadFiles(db: ReturnType<typeof createTypedDB>) {
  if (!fs.existsSync(PROCESSED_DIR)) {
    console.log('[Ingest] No processed files found at', PROCESSED_DIR);
    console.log('[Ingest] Run with --download-only first, or run the full pipeline');
    return 0;
  }

  const files = fs.readdirSync(PROCESSED_DIR).filter((f) => f.endsWith('.json'));
  console.log(`[Ingest] Found ${files.length} processed files to upload`);

  let uploaded = 0;
  let skipped = 0;

  for (const fileName of files) {
    try {
      const filePath = path.join(PROCESSED_DIR, fileName);
      const data = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as Record<string, unknown>;

      const fileId = data['_id'] as string;
      if (!fileId) { skipped++; continue; }

      const now = Date.now();
      const fileDoc: File = {
        _id: fileId,
        version: 1,
        created: new Date(now),
        updated: new Date(now),
        type: (data['type'] as string) ?? 'markdown',
        title: (data['title'] as string) ?? fileName,
        markdown: (data['markdown'] as string) ?? undefined,
        text: (data['text'] as string) ?? null,
        lang: (data['lang'] as string) ?? 'en',
        tags: (data['tags'] as string[]) ?? [],
        userId: BAHAI_BOT_ID,
        communityOwnerIds: (data['communityOwnerIds'] as string[]) ?? ['bahai'],
        bookMetadata: data['bookMetadata'] as File['bookMetadata'],
      };

      await db.setDoc(collections.file, fileDoc);
      uploaded++;

      if (uploaded % 20 === 0) {
        console.log(`[Ingest] Uploaded ${uploaded}/${files.length}...`);
      }
    } catch (error) {
      console.error(`[Ingest] Failed to upload ${fileName}:`, error);
      skipped++;
    }
  }

  console.log(`[Ingest] Upload complete: ${uploaded} uploaded, ${skipped} skipped`);
  return uploaded;
}

// ── Chunk and create fragments ──────────────────────────────────────

const CHUNK_SIZE = 500; // characters per chunk
const CHUNK_OVERLAP = 50;

async function createFragments(_db: ReturnType<typeof createTypedDB>) {
  // Read from processed files on disk to avoid large DB queries
  if (!fs.existsSync(PROCESSED_DIR)) {
    console.log('[Ingest] No processed directory found');
    return 0;
  }

  const jsonFiles = fs.readdirSync(PROCESSED_DIR).filter((f) => f.endsWith('.json'));
  console.log(`[Ingest] Creating fragments from ${jsonFiles.length} processed files`);

  let created = 0;

  for (const fileName of jsonFiles) {
    const data = JSON.parse(fs.readFileSync(path.join(PROCESSED_DIR, fileName), 'utf-8')) as Record<string, unknown>;
    const fileId = data['_id'] as string;
    if (!fileId) continue;

    const text = (data['text'] as string) ?? (data['markdown'] as string) ?? '';
    const tags = (data['tags'] as string[]) ?? [];
    if (text.length < 10) continue;

    // Check if fragments already exist
    const existCheck = await queryWithRetry(
      `SELECT EXISTS(SELECT 1 FROM "fileFragment" WHERE _id = $1) as has`,
      [`${fileId}:0`],
    );
    if ((existCheck.rows[0] as Record<string, unknown>)?.['has'] === true) {
      console.log(`[Ingest] ${fileId}: fragments exist, skipping`);
      continue;
    }

    // Split into chunks and batch insert
    const values: string[] = [];
    const params: unknown[] = [];
    let pos = 0;
    let chunkIdx = 0;
    let paramIdx = 1;

    while (pos < text.length) {
      const end = Math.min(pos + CHUNK_SIZE, text.length);
      const chunkText = text.slice(pos, end);
      const fragmentId = `${fileId}:${chunkIdx}`;
      const jsonData = JSON.stringify({
        _id: fragmentId, fileId, chunkIndex: chunkIdx,
        text: chunkText, tags, charStart: pos, charEnd: end,
        version: 1, created: Date.now(), updated: Date.now(),
      });

      values.push(`($${paramIdx}, $${paramIdx + 1})`);
      params.push(fragmentId, jsonData);
      paramIdx += 2;

      chunkIdx++;
      created++;
      pos = end - CHUNK_OVERLAP;
      if (pos >= text.length) break;

      // Batch every 50 chunks
      if (values.length >= 50) {
        await queryWithRetry(
          `INSERT INTO "fileFragment" (_id, data) VALUES ${values.join(',')} ON CONFLICT (_id) DO NOTHING`,
          params,
        );
        values.length = 0;
        params.length = 0;
        paramIdx = 1;
      }
    }

    // Flush remaining
    if (values.length > 0) {
      await pgQuery(
        `INSERT INTO "fileFragment" (_id, data) VALUES ${values.join(',')} ON CONFLICT (_id) DO NOTHING`,
        params,
      );
    }

    console.log(`[Ingest] ${fileId}: ${chunkIdx} fragments`);
  }

  console.log(`[Ingest] Created ${created} new fragments`);
  return created;
}

// ── Create embeddings ───────────────────────────────────────────────

async function createEmbeddings() {
  const { createEmbeddingClient, ensureQdrantCollection, upsertVector } = await import('ugly-app/server');
  const client = createEmbeddingClient();

  // Ensure Qdrant collection exists
  const QDRANT_COLLECTION = 'fileFragment';
  const VECTOR_DIM = 1536; // OpenAI text-embedding-3-small
  try {
    await ensureQdrantCollection(QDRANT_COLLECTION, VECTOR_DIM);
    console.log('[Ingest] Qdrant collection ensured');
  } catch (err) {
    console.warn('[Ingest] Could not ensure Qdrant collection:', (err as Error).message);
  }

  // Get fragments without embeddings
  const result = await queryWithRetry(
    `SELECT data->>'_id' as id, data->>'text' as text FROM "fileFragment" LIMIT 2200`,
    [],
  );

  console.log(`[Ingest] Creating embeddings for ${result.rows.length} fragments...`);
  let embedded = 0;

  for (const row of result.rows) {
    const id = row['id'] as string;
    const text = row['text'] as string;
    if (!text || text.length < 5) continue;

    try {
      const vector = await client.embed(text) as number[];

      // Upsert into Qdrant
      await upsertVector(QDRANT_COLLECTION, id, vector);
      embedded++;

      if (embedded % 50 === 0) {
        console.log(`[Ingest] Embedded ${embedded}/${result.rows.length}...`);
      }
    } catch (err) {
      console.error(`[Ingest] Embed error for ${id}:`, (err as Error).message);
      // If the embedding provider is not available, stop
      if ((err as Error).message.includes('No provider') || (err as Error).message.includes('API key')) {
        console.error('[Ingest] Embedding provider not available — skipping embedding step');
        break;
      }
    }
  }

  console.log(`[Ingest] Created ${embedded} embeddings`);
  return embedded;
}

// ── Main ────────────────────────────────────────────────────────────

async function main() {
  const args = process.argv.slice(2);
  const downloadOnly = args.includes('--download-only');
  const uploadOnly = args.includes('--upload-only');
  const embedOnly = args.includes('--embed-only');
  const source = args.find((a, i) => args[i - 1] === '--source');

  // Step 1: Download and process (uses the existing bahaiText pipeline)
  if (!uploadOnly && !embedOnly) {
    console.log('\n=== Step 1: Download ===');
    const { bahaiTextDownload, bahaiTextProcess } = await import('./bahaiText.js');
    await bahaiTextDownload({ source, dryRun: false } as never);

    console.log('\n=== Step 1b: Process raw files ===');
    bahaiTextProcess({ source, dryRun: false } as never);
  }

  if (downloadOnly) {
    console.log('\n[Ingest] Download complete. Run without --download-only to upload.');
    process.exit(0);
  }

  // Connect to DB for remaining steps
  const db = await connectDB();

  // Step 2: Upload processed files to DB
  if (!embedOnly) {
    console.log('\n=== Step 2: Upload to DB ===');
    await uploadFiles(db);

    console.log('\n=== Step 3: Create Fragments ===');
    await createFragments(db);
  }

  // Step 4: Create embeddings
  console.log('\n=== Step 4: Embeddings ===');
  await createEmbeddings();

  console.log('\n[Ingest] Pipeline complete!');
  process.exit(0);
}

main().catch((err) => {
  console.error('[Ingest] Fatal error:', err);
  process.exit(1);
});
