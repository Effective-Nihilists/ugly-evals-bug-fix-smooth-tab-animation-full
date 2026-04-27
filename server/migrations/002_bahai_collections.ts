import type { query as pgQuery } from 'ugly-app/server';

// Migration: Add Bahá'í app collections (file, fileFragment, bahaiFastAlarmSettings, bahaiTextBookmark)

export async function up(query: typeof pgQuery): Promise<void> {
  // ── bahaiTextBookmark ──────────────────────────────────────────────────
  await query(`CREATE TABLE IF NOT EXISTS "bahaiTextBookmark" (
    _id      TEXT PRIMARY KEY,
    data     JSONB NOT NULL,
    created  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated  TIMESTAMPTZ NOT NULL DEFAULT now(),
    version  INTEGER NOT NULL DEFAULT 1
  )`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_bahaiTextBookmark_data" ON "bahaiTextBookmark" USING GIN (data)`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_bahaiTextBookmark_userPrivateId" ON "bahaiTextBookmark" ((data->>'userPrivateId'))`);

  // ── bahaiFastAlarmSettings ────────────────────────────────────────────
  await query(`CREATE TABLE IF NOT EXISTS "bahaiFastAlarmSettings" (
    _id      TEXT PRIMARY KEY,
    data     JSONB NOT NULL,
    created  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated  TIMESTAMPTZ NOT NULL DEFAULT now(),
    version  INTEGER NOT NULL DEFAULT 1
  )`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_bahaiFastAlarmSettings_data" ON "bahaiFastAlarmSettings" USING GIN (data)`);

  // ── file ─────────────────────────────────────────────────────────────
  await query(`CREATE TABLE IF NOT EXISTS "file" (
    _id      TEXT PRIMARY KEY,
    data     JSONB NOT NULL,
    created  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated  TIMESTAMPTZ NOT NULL DEFAULT now(),
    version  INTEGER NOT NULL DEFAULT 1
  )`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_file_data" ON "file" USING GIN (data)`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_file_type" ON "file" ((data->>'type'))`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_file_userId" ON "file" ((data->>'userId'))`);

  // ── fileFragment ─────────────────────────────────────────────────────
  await query(`CREATE TABLE IF NOT EXISTS "fileFragment" (
    _id      TEXT PRIMARY KEY,
    data     JSONB NOT NULL,
    created  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated  TIMESTAMPTZ NOT NULL DEFAULT now(),
    version  INTEGER NOT NULL DEFAULT 1
  )`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_fileFragment_data" ON "fileFragment" USING GIN (data)`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_fileFragment_fileId" ON "fileFragment" ((data->>'fileId'))`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_fileFragment_embedding" ON "fileFragment" USING GIN ((data->'embedding'))`);

  // Enable pgvector extension for embedding similarity search (if not already enabled)
  await query(`CREATE EXTENSION IF NOT EXISTS vector`);
}

export async function down(query: typeof pgQuery): Promise<void> {
  await query(`DROP TABLE IF EXISTS "fileFragment"`);
  await query(`DROP TABLE IF EXISTS "file"`);
  await query(`DROP TABLE IF EXISTS "bahaiFastAlarmSettings"`);
  await query(`DROP TABLE IF EXISTS "bahaiTextBookmark"`);
}
