import fs from 'fs';
import os from 'os';
import path from 'path';
import Database from 'better-sqlite3';
import { createDatabase } from '../src/config/database';

export interface TestDbContext {
  db: Database.Database;
  dbPath: string;
  cleanup: () => void;
}

/**
 * Creates an isolated file-backed SQLite database in the OS temp directory
 * for integration tests, and removes it on cleanup.
 */
export function createTestDb(): TestDbContext {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'event-booking-test-'));
  const dbPath = path.join(tmpDir, 'test.db');
  const db = createDatabase(dbPath);

  const cleanup = () => {
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  };

  return { db, dbPath, cleanup };
}
