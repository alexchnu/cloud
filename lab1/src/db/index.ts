import path from "path";
import { runMigrations } from "./migrate";
import { runSeed } from "./seed";

export type DbMode = "sqlite" | "postgres";

export interface DbAdapter {
  run(sql: string, params?: unknown[]): Promise<{ lastID?: number; changes?: number }>;
  all<T = unknown>(sql: string, params?: unknown[]): Promise<T[]>;
  get<T = unknown>(sql: string, params?: unknown[]): Promise<T | undefined>;
  close(): Promise<void>;
}

// ── SQLite adapter ────────────────────────────────────────────────────────────

class SqliteAdapter implements DbAdapter {
  private db: import("better-sqlite3").Database;

  constructor(dbPath: string) {
    // require at runtime so the pg package isn't loaded when using SQLite
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Database = require("better-sqlite3");
    this.db = new Database(dbPath);
    this.db.pragma("journal_mode = WAL");
    this.db.pragma("foreign_keys = ON");
  }

  async run(sql: string, params: unknown[] = []) {
    const stmt = this.db.prepare(sql);
    const result = stmt.run(...params);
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

// ── PostgreSQL adapter ────────────────────────────────────────────────────────

class PgAdapter implements DbAdapter {
  private pool: import("pg").Pool;

  constructor(connectionString: string) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { Pool } = require("pg");
    this.pool = new Pool({ connectionString });
  }

  // Replace ? placeholders with $1, $2, … for PostgreSQL
  private toPositional(sql: string): string {
    let i = 0;
    return sql.replace(/\?/g, () => `$${++i}`);
  }

  async run(sql: string, params: unknown[] = []) {
    const result = await this.pool.query(this.toPositional(sql), params);
    return { changes: result.rowCount ?? 0 };
  }

  async all<T>(sql: string, params: unknown[] = []): Promise<T[]> {
    const result = await this.pool.query(this.toPositional(sql), params);
    return result.rows as T[];
  }

  async get<T>(sql: string, params: unknown[] = []): Promise<T | undefined> {
    const result = await this.pool.query(this.toPositional(sql), params);
    return result.rows[0] as T | undefined;
  }

  async close() {
    await this.pool.end();
  }
}

// ── Singleton ─────────────────────────────────────────────────────────────────

let instance: DbAdapter | null = null;

export function getDb(): DbAdapter {
  if (!instance) throw new Error("DB not initialized — call initDb() first");
  return instance;
}

export async function initDb(overrideInstance?: DbAdapter): Promise<DbAdapter> {
  if (overrideInstance) {
    instance = overrideInstance;
    return instance;
  }

  const dbUrl = process.env.DATABASE_URL;
  const isPg = !!dbUrl;

  if (isPg) {
    console.log("Using external PostgreSQL database");
    instance = new PgAdapter(dbUrl!);
  } else {
    const dbPath = process.env.DB_PATH ?? path.join("/data", "library.db");
    console.log(`Using embedded SQLite database at ${dbPath}`);
    instance = new SqliteAdapter(dbPath);
  }

  await runMigrations(instance, isPg);

  // Seed only when tables are empty
  const row = await instance.get<{ c: number }>("SELECT COUNT(*) AS c FROM authors");
  if (Number(row?.c) === 0) {
    console.log("Seeding initial data...");
    await runSeed(instance);
  }

  return instance;
}

export function resetDb() {
  instance = null;
}
