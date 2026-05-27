import { Router, Request, Response } from "express";
import { getDb } from "../db";

const router = Router();

interface Author {
  id: number;
  name: string;
  bio: string | null;
}

router.get("/", async (_req: Request, res: Response) => {
  const rows = await getDb().all<Author>("SELECT * FROM authors ORDER BY id");
  res.json(rows);
});

router.get("/:id", async (req: Request, res: Response) => {
  const author = await getDb().get<Author>(
    "SELECT * FROM authors WHERE id = ?",
    [req.params.id]
  );
  if (!author) return res.status(404).json({ error: "Author not found" });
  res.json(author);
});

router.post("/", async (req: Request, res: Response) => {
  const { name, bio } = req.body as { name?: string; bio?: string };
  if (!name?.trim()) return res.status(400).json({ error: "name is required" });

  const { lastID } = await getDb().run(
    "INSERT INTO authors(name, bio) VALUES(?, ?)",
    [name.trim(), bio ?? null]
  );
  const created = await getDb().get<Author>(
    "SELECT * FROM authors WHERE id = ?",
    [lastID]
  );
  res.status(201).json(created);
});

router.put("/:id", async (req: Request, res: Response) => {
  const { name, bio } = req.body as { name?: string; bio?: string };
  if (!name?.trim()) return res.status(400).json({ error: "name is required" });

  const { changes } = await getDb().run(
    "UPDATE authors SET name = ?, bio = ? WHERE id = ?",
    [name.trim(), bio ?? null, req.params.id]
  );
  if (!changes) return res.status(404).json({ error: "Author not found" });

  const updated = await getDb().get<Author>(
    "SELECT * FROM authors WHERE id = ?",
    [req.params.id]
  );
  res.json(updated);
});

router.delete("/:id", async (req: Request, res: Response) => {
  const { changes } = await getDb().run(
    "DELETE FROM authors WHERE id = ?",
    [req.params.id]
  );
  if (!changes) return res.status(404).json({ error: "Author not found" });
  res.status(204).send();
});

export default router;
