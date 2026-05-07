import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

describe('friends migrations', () => {
  it('keeps a compatibility migration for friendly challenge schedule columns', () => {
    const migrationsDir = join(process.cwd(), 'prisma', 'migrations');
    const migration = readdirSync(migrationsDir)
      .filter((name) => name.includes('friendly_challenge_schedule_backfill'))
      .map((name) => join(migrationsDir, name, 'migration.sql'))
      .find((path) => existsSync(path));

    assert.ok(migration, 'missing friendly challenge schedule backfill migration');

    const sql = readFileSync(migration, 'utf8');
    assert.match(sql, /ADD COLUMN IF NOT EXISTS "scheduledAt"/);
    assert.match(sql, /ADD COLUMN IF NOT EXISTS "venue"/);
    assert.match(sql, /ADD COLUMN IF NOT EXISTS "fixtureId"/);
    assert.match(sql, /CREATE INDEX IF NOT EXISTS "FriendlyChallenge_fixtureId_idx"/);
  });
});
