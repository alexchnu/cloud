import { Router, Request, Response } from "express";
import { getDb } from "../db";

const router = Router();

interface Book {
  id: number;
  title: string;
  author_id: number;
}

router.get("/", async (_req: Request, res: Response) => {
  const rows = await getDb().all<Book>(
    `SELECT b.*, a.name AS author_name
     FROM books b JOIN authors a ON b.author_id = a.id
     ORDER BY b.id`
  );
  res.json(rows);
});

router.get("/:id", async (req: Request, res: Response) => {
  const book = await getDb().get<Book>(
    `SELECT b.*, a.name AS author_name
     FROM books b JOIN authors a ON b.author_id = a.id
     WHERE b.id = ?`,
    [req.params.id]
  );
  if (!book) return res.status(404).json({ error: "Book not found" });
  res.json(book);
});

router.post("/", async (req: Request, res: Response) => {
  const { title, author_id } = req.body as { title?: string; author_id?: number };
  if (!title?.trim()) return res.status(400).json({ error: "title is required" });
  if (!author_id) return res.status(400).json({ error: "author_id is required" });

  const author = await getDb().get("SELECT id FROM authors WHERE id = ?", [author_id]);
  if (!author) return res.status(400).json({ error: "Author does not exist" });

  const { lastID } = await getDb().run(
    "INSERT INTO books(title, author_id) VALUES(?, ?)",
    [title.trim(), author_id]
  );
  const created = await getDb().get<Book>(
    "SELECT b.*, a.name AS author_name FROM books b JOIN authors a ON b.author_id = a.id WHERE b.id = ?",
    [lastID]
  );
  res.status(201).json(created);
});

router.put("/:id", async (req: Request, res: Response) => {
  const { title, author_id } = req.body as { title?: string; author_id?: number };
  if (!title?.trim()) return res.status(400).json({ error: "title is required" });
  if (!author_id) return res.status(400).json({ error: "author_id is required" });

  const author = await getDb().get("SELECT id FROM authors WHERE id = ?", [author_id]);
  if (!author) return res.status(400).json({ error: "Author does not exist" });

  const { changes } = await getDb().run(
    "UPDATE books SET title = ?, author_id = ? WHERE id = ?",
    [title.trim(), author_id, req.params.id]
  );
  if (!changes) return res.status(404).json({ error: "Book not found" });

  const updated = await getDb().get<Book>(
    "SELECT b.*, a.name AS author_name FROM books b JOIN authors a ON b.author_id = a.id WHERE b.id = ?",
    [req.params.id]
  );
  res.json(updated);
});

router.delete("/:id", async (req: Request, res: Response) => {
  const { changes } = await getDb().run(
    "DELETE FROM books WHERE id = ?",
    [req.params.id]
  );
  if (!changes) return res.status(404).json({ error: "Book not found" });
  res.status(204).send();
});

export default router;
