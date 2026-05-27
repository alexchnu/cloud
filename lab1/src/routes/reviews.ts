import { Router, Request, Response } from "express";
import { getDb } from "../db";

const router = Router();

interface Review {
  id: number;
  book_id: number;
  rating: number;
  comment: string | null;
}

router.get("/", async (_req: Request, res: Response) => {
  const rows = await getDb().all<Review>(
    `SELECT r.*, b.title AS book_title
     FROM reviews r JOIN books b ON r.book_id = b.id
     ORDER BY r.id`
  );
  res.json(rows);
});

router.get("/:id", async (req: Request, res: Response) => {
  const review = await getDb().get<Review>(
    `SELECT r.*, b.title AS book_title
     FROM reviews r JOIN books b ON r.book_id = b.id
     WHERE r.id = ?`,
    [req.params.id]
  );
  if (!review) return res.status(404).json({ error: "Review not found" });
  res.json(review);
});

router.post("/", async (req: Request, res: Response) => {
  const { book_id, rating, comment } = req.body as {
    book_id?: number;
    rating?: number;
    comment?: string;
  };
  if (!book_id) return res.status(400).json({ error: "book_id is required" });
  if (rating == null || rating < 1 || rating > 5)
    return res.status(400).json({ error: "rating must be between 1 and 5" });

  const book = await getDb().get("SELECT id FROM books WHERE id = ?", [book_id]);
  if (!book) return res.status(400).json({ error: "Book does not exist" });

  const { lastID } = await getDb().run(
    "INSERT INTO reviews(book_id, rating, comment) VALUES(?, ?, ?)",
    [book_id, rating, comment ?? null]
  );
  const created = await getDb().get<Review>(
    "SELECT r.*, b.title AS book_title FROM reviews r JOIN books b ON r.book_id = b.id WHERE r.id = ?",
    [lastID]
  );
  res.status(201).json(created);
});

router.put("/:id", async (req: Request, res: Response) => {
  const { book_id, rating, comment } = req.body as {
    book_id?: number;
    rating?: number;
    comment?: string;
  };
  if (!book_id) return res.status(400).json({ error: "book_id is required" });
  if (rating == null || rating < 1 || rating > 5)
    return res.status(400).json({ error: "rating must be between 1 and 5" });

  const book = await getDb().get("SELECT id FROM books WHERE id = ?", [book_id]);
  if (!book) return res.status(400).json({ error: "Book does not exist" });

  const { changes } = await getDb().run(
    "UPDATE reviews SET book_id = ?, rating = ?, comment = ? WHERE id = ?",
    [book_id, rating, comment ?? null, req.params.id]
  );
  if (!changes) return res.status(404).json({ error: "Review not found" });

  const updated = await getDb().get<Review>(
    "SELECT r.*, b.title AS book_title FROM reviews r JOIN books b ON r.book_id = b.id WHERE r.id = ?",
    [req.params.id]
  );
  res.json(updated);
});

router.delete("/:id", async (req: Request, res: Response) => {
  const { changes } = await getDb().run(
    "DELETE FROM reviews WHERE id = ?",
    [req.params.id]
  );
  if (!changes) return res.status(404).json({ error: "Review not found" });
  res.status(204).send();
});

export default router;
