import Database from 'better-sqlite3';
import { User, UserRole } from '../types';

export class UserRepository {
  constructor(private readonly db: Database.Database) {}

  findByEmail(email: string): User | undefined {
    return this.db
      .prepare('SELECT id, name, email, passwordHash, role, createdAt FROM users WHERE LOWER(email) = LOWER(?)')
      .get(email) as User | undefined;
  }

  findById(id: number): User | undefined {
    return this.db
      .prepare('SELECT id, name, email, passwordHash, role, createdAt FROM users WHERE id = ?')
      .get(id) as User | undefined;
  }

  create(name: string, email: string, passwordHash: string, role: UserRole = 'user'): User {
    const result = this.db
      .prepare('INSERT INTO users (name, email, passwordHash, role) VALUES (?, ?, ?, ?)')
      .run(name, email.toLowerCase(), passwordHash, role);

    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to retrieve created user');
    }
    return created;
  }
}
