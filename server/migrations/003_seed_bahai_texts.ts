import type { query as pgQuery } from 'ugly-app/server';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Migration: Seed Bahá'í text files and their text fragments from processed JSON data.
// Idempotent — deletes all existing system files/fragments then re-seeds.

const CHUNK_SIZE = 500;
const CHUNK_OVERLAP = 50;

export async function up(query: typeof pgQuery): Promise<void> {
  const processedDir = path.join(__dirname, '../../data/bahai/processed');
  const files = fs.readdirSync(processedDir).filter(f => f.endsWith('.json')).sort();

  // Clean existing system data
  console.log('[migration 003] Cleaning existing system files/fragments...');
  await query(`DELETE FROM "fileFragment" WHERE data->>'fileId' IN (SELECT _id FROM "file" WHERE data->>'userId' IN ('system', 'bahai-text-bot'))`);
  await query(`DELETE FROM "file" WHERE data->>'userId' IN ('system', 'bahai-text-bot')`);
  console.log('[migration 003] Cleaned.');

  for (const fileName of files) {
    const raw = fs.readFileSync(path.join(processedDir, fileName), 'utf-8');
    const d = JSON.parse(raw);
    const fileId = d._id as string;
    const text = (d.text || d.markdown || '') as string;
    const tags = (d.tags || []) as string[];

    const fileData = JSON.stringify({
      _id: fileId,
      type: d.type || 'markdown',
      title: d.title || '',
      text,
      markdown: d.markdown || '',
      tags,
      lang: d.lang || 'en',
      userId: 'system',
      communityOwnerIds: d.communityOwnerIds || [],
      public: true,
      indexable: true,
      bookMetadata: d.bookMetadata || null,
      verificationStatus: d.verificationStatus || 'verified',
      version: 1,
      created: Date.now(),
      updated: Date.now(),
    });

    await query(
      `INSERT INTO "file" (_id, data) VALUES ($1, $2::jsonb)`,
      [fileId, fileData],
    );

    // Generate fragments
    const fragments: [string, string][] = [];
    let pos = 0;
    let chunkIdx = 0;

    while (pos < text.length) {
      const end = Math.min(pos + CHUNK_SIZE, text.length);
      const chunkText = text.slice(pos, end);
      const fragId = `${fileId}:${chunkIdx}`;

      const fragData = JSON.stringify({
        _id: fragId,
        fileId,
        chunkIndex: chunkIdx,
        text: chunkText,
        tags,
        charStart: pos,
        charEnd: end,
        version: 1,
        created: Date.now(),
        updated: Date.now(),
      });

      fragments.push([fragId, fragData]);
      chunkIdx++;

      const nextPos = end - CHUNK_OVERLAP;
      if (nextPos <= pos || end >= text.length) break;
      pos = nextPos;
    }

    // Insert fragments in batches of 50
    for (let i = 0; i < fragments.length; i += 50) {
      const batch = fragments.slice(i, i + 50);
      await insertBatch(query, batch);
    }

    console.log(`[migration 003] Seeded ${fileId}: ${fragments.length} fragments (${Math.round(text.length / 1024)}KB text)`);
  }
}

async function insertBatch(
  query: typeof pgQuery,
  batch: [string, string][],
): Promise<void> {
  const values: string[] = [];
  const params: unknown[] = [];
  let idx = 1;
  for (const [id, data] of batch) {
    values.push(`($${idx}, $${idx + 1}::jsonb)`);
    params.push(id, data);
    idx += 2;
  }
  await query(
    `INSERT INTO "fileFragment" (_id, data) VALUES ${values.join(', ')}`,
    params,
  );
}

export async function down(query: typeof pgQuery): Promise<void> {
  await query(`DELETE FROM "fileFragment" WHERE data->>'fileId' IN (SELECT _id FROM "file" WHERE data->>'userId' = 'system')`);
  await query(`DELETE FROM "file" WHERE data->>'userId' = 'system'`);
}
