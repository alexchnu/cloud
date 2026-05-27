import { initDb, resetDb, DbAdapter } from "../src/db";
import { runMigrations } from "../src/db/migrate";
import { runSeed } from "../src/db/seed";

// In-memory SQLite adapter for tests (no file I/O, isolated per suite)
class InMemoryDb implements DbAdapter {
  private db: import("better-sqlite3").Database;

  constructor() {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Database = require("better-sqlite3");
    this.db = new Database(":memory:");
    this.db.pragma("foreign_keys = ON");
  }

  async run(sql: string, params: unknown[] = []) {
    const result = this.db.prepare(sql).run(...params);
    return { lastID: Number(result.lastInsertRowid), changes: result.changes };
  }

  async all<T>(sql: string, params: unknown[] = []): Promise<T[]> {
    return this.db.prepare(sql).all(...params) as T[];
  }

  async get<T>(sql: string, params: unknown[] = []): Promise<T | undefined> {
    return this.db.prepare(sql).get(...params) as T | undefined;
  }

  async close() {
    this.db.close();
  }
}

export async function createTestDb(): Promise<DbAdapter> {
  const db = new InMemoryDb();
  await runMigrations(db, false);
  await runSeed(db);
  await initDb(db);
  return db;
}

export async function teardownTestDb(db: DbAdapter) {
  await db.close();
  resetDb();
}
