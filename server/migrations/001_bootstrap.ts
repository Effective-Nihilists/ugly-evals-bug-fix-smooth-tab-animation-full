import type { query as pgQuery } from 'ugly-app/server';

// Bootstrap migration — creates all tables and indexes.
// Generated automatically. Safe to run on existing databases.

export async function up(query: typeof pgQuery): Promise<void> {
  await query(`CREATE TABLE IF NOT EXISTS "billingCharge" (
    _id      TEXT PRIMARY KEY,
    data     JSONB NOT NULL,
    created  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated  TIMESTAMPTZ NOT NULL DEFAULT now(),
    version  INTEGER NOT NULL DEFAULT 1
  )`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_billingCharge_data" ON "billingCharge" USING GIN (data)`);
  await query(`CREATE TABLE IF NOT EXISTS "billingSpend" (
    _id      TEXT PRIMARY KEY,
    data     JSONB NOT NULL,
    created  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated  TIMESTAMPTZ NOT NULL DEFAULT now(),
    version  INTEGER NOT NULL DEFAULT 1
  )`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_billingSpend_data" ON "billingSpend" USING GIN (data)`);
  await query(`CREATE TABLE IF NOT EXISTS "consoleLog" (
    _id      TEXT PRIMARY KEY,
    data     JSONB NOT NULL,
    created  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated  TIMESTAMPTZ NOT NULL DEFAULT now(),
    version  INTEGER NOT NULL DEFAULT 1
  )`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_consoleLog_data" ON "consoleLog" USING GIN (data)`);
  await query(`CREATE TABLE IF NOT EXISTS "errorLog" (
    _id      TEXT PRIMARY KEY,
    data     JSONB NOT NULL,
    created  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated  TIMESTAMPTZ NOT NULL DEFAULT now(),
    version  INTEGER NOT NULL DEFAULT 1
  )`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_errorLog_data" ON "errorLog" USING GIN (data)`);
  await query(`CREATE TABLE IF NOT EXISTS "eventCounter" (
    _id      TEXT PRIMARY KEY,
    data     JSONB NOT NULL,
    created  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated  TIMESTAMPTZ NOT NULL DEFAULT now(),
    version  INTEGER NOT NULL DEFAULT 1
  )`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_eventCounter_data" ON "eventCounter" USING GIN (data)`);
  await query(`CREATE TABLE IF NOT EXISTS "eventLog" (
    _id      TEXT PRIMARY KEY,
    data     JSONB NOT NULL,
    created  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated  TIMESTAMPTZ NOT NULL DEFAULT now(),
    version  INTEGER NOT NULL DEFAULT 1
  )`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_eventLog_data" ON "eventLog" USING GIN (data)`);
  await query(`CREATE TABLE IF NOT EXISTS "perfLog" (
    _id      TEXT PRIMARY KEY,
    data     JSONB NOT NULL,
    created  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated  TIMESTAMPTZ NOT NULL DEFAULT now(),
    version  INTEGER NOT NULL DEFAULT 1
  )`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_perfLog_data" ON "perfLog" USING GIN (data)`);
  await query(`CREATE TABLE IF NOT EXISTS "scheduled" (
    _id      TEXT PRIMARY KEY,
    data     JSONB NOT NULL,
    created  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated  TIMESTAMPTZ NOT NULL DEFAULT now(),
    version  INTEGER NOT NULL DEFAULT 1
  )`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_scheduled_data" ON "scheduled" USING GIN (data)`);
  await query(`CREATE TABLE IF NOT EXISTS "todo" (
    _id      TEXT PRIMARY KEY,
    data     JSONB NOT NULL,
    created  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated  TIMESTAMPTZ NOT NULL DEFAULT now(),
    version  INTEGER NOT NULL DEFAULT 1
  )`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_todo_data" ON "todo" USING GIN (data)`);
  await query(`CREATE TABLE IF NOT EXISTS "user" (
    _id      TEXT PRIMARY KEY,
    data     JSONB NOT NULL,
    created  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated  TIMESTAMPTZ NOT NULL DEFAULT now(),
    version  INTEGER NOT NULL DEFAULT 1
  )`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_user_data" ON "user" USING GIN (data)`);
  await query(`CREATE TABLE IF NOT EXISTS "userCredits" (
    _id      TEXT PRIMARY KEY,
    data     JSONB NOT NULL,
    created  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated  TIMESTAMPTZ NOT NULL DEFAULT now(),
    version  INTEGER NOT NULL DEFAULT 1
  )`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_userCredits_data" ON "userCredits" USING GIN (data)`);
  await query(`CREATE TABLE IF NOT EXISTS "voice" (
    _id      TEXT PRIMARY KEY,
    data     JSONB NOT NULL,
    created  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated  TIMESTAMPTZ NOT NULL DEFAULT now(),
    version  INTEGER NOT NULL DEFAULT 1
  )`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_voice_data" ON "voice" USING GIN (data)`);
  await query(`CREATE TABLE IF NOT EXISTS "workerDelayedJobs" (
    _id      TEXT PRIMARY KEY,
    data     JSONB NOT NULL,
    created  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated  TIMESTAMPTZ NOT NULL DEFAULT now(),
    version  INTEGER NOT NULL DEFAULT 1
  )`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_workerDelayedJobs_data" ON "workerDelayedJobs" USING GIN (data)`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_billingSpend_created" ON "billingSpend" ((data->>'created'))`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_consoleLog_created" ON "consoleLog" ((data->>'created'))`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_errorLog_created" ON "errorLog" ((data->>'created'))`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_eventLog_created" ON "eventLog" ((data->>'created'))`);
  await query(`CREATE INDEX IF NOT EXISTS "idx_perfLog_created" ON "perfLog" ((data->>'created'))`);
  await query(`CREATE UNIQUE INDEX IF NOT EXISTS "idx_user_email_unique" ON "user" ((data->>'email'))`);
}
