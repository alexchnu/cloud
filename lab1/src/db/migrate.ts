import { DbAdapter } from "./index";

export async function runMigrations(db: DbAdapter, isPg: boolean): Promise<void> {
  const serial = isPg ? "SERIAL PRIMARY KEY" : "INTEGER PRIMARY KEY AUTOINCREMENT";

  await db.run(`
    CREATE TABLE IF NOT EXISTS authors (
      id   ${serial},
      name TEXT NOT NULL,
      bio  TEXT
    )
  `);

  await db.run(`
    CREATE TABLE IF NOT EXISTS books (
      id        ${serial},
      title     TEXT NOT NULL,
      author_id INTEGER NOT NULL REFERENCES authors(id) ON DELETE CASCADE
    )
  `);

  await db.run(`
    CREATE TABLE IF NOT EXISTS reviews (
      id      ${serial},
      book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
      rating  INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
      comment TEXT
    )
  `);
}
