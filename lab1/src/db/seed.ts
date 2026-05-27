import { DbAdapter } from "./index";

export async function runSeed(db: DbAdapter): Promise<void> {
  const { lastID: a1 } = await db.run(
    "INSERT INTO authors(name, bio) VALUES(?, ?)",
    ["George Orwell", "English novelist and essayist"]
  );
  const { lastID: a2 } = await db.run(
    "INSERT INTO authors(name, bio) VALUES(?, ?)",
    ["Frank Herbert", "American science fiction author"]
  );

  const { lastID: b1 } = await db.run(
    "INSERT INTO books(title, author_id) VALUES(?, ?)",
    ["1984", a1]
  );
  const { lastID: b2 } = await db.run(
    "INSERT INTO books(title, author_id) VALUES(?, ?)",
    ["Animal Farm", a1]
  );
  const { lastID: b3 } = await db.run(
    "INSERT INTO books(title, author_id) VALUES(?, ?)",
    ["Dune", a2]
  );

  await db.run(
    "INSERT INTO reviews(book_id, rating, comment) VALUES(?, ?, ?)",
    [b1, 5, "A masterpiece of dystopian fiction"]
  );
  await db.run(
    "INSERT INTO reviews(book_id, rating, comment) VALUES(?, ?, ?)",
    [b2, 4, "A sharp political allegory"]
  );
  await db.run(
    "INSERT INTO reviews(book_id, rating, comment) VALUES(?, ?, ?)",
    [b3, 5, "Epic world-building"]
  );
}
