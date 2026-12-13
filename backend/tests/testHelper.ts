import fs from 'fs';
import os from 'os';
import path from 'path';
import bcrypt from 'bcryptjs';
import Database from 'better-sqlite3';
import jwt from 'jsonwebtoken';
import { createDatabase } from '../src/config/database';
import { getJwtSecret } from '../src/config/jwt';
import { UserRepository } from '../src/repositories/userRepository';
import { UserRole } from '../src/types';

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

/**
 * Seeds a user with the requested role and returns a valid signed JWT for test requests.
 */
export async function seedAuthUser(
  db: Database.Database,
  overrides: { name?: string; email?: string; password?: string; role?: UserRole } = {}
): Promise<{ userId: number; email: string; role: UserRole; token: string }> {
  const userRepo = new UserRepository(db);
  const role: UserRole = overrides.role ?? 'user';
  const email = overrides.email ?? `${role}-${Date.now()}-${Math.random()}@example.com`;
  const name = overrides.name ?? `Test ${role}`;
  const password = overrides.password ?? 'Password123';

  const passwordHash = await bcrypt.hash(password, 4);
  const user = userRepo.create(name, email, passwordHash, role);
  const token = jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    getJwtSecret(),
    { expiresIn: '1h' }
  );

  return { userId: user.id, email: user.email, role: user.role, token };
}
