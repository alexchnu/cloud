import request from "supertest";
import app from "../src/app";
import { DbAdapter } from "../src/db";
import { createTestDb, teardownTestDb } from "./setup";

let db: DbAdapter;

beforeAll(async () => {
  db = await createTestDb();
});

afterAll(async () => {
  await teardownTestDb(db);
});

describe("GET /books", () => {
  it("returns 200 with a list of books", async () => {
    const res = await request(app).get("/books");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it("includes author_name in each book", async () => {
    const res = await request(app).get("/books");
    expect(res.body[0]).toHaveProperty("author_name");
  });
});

describe("GET /books/:id", () => {
  it("returns 200 with the book", async () => {
    const res = await request(app).get("/books/1");
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(1);
  });

  it("returns 404 for non-existent book", async () => {
    const res = await request(app).get("/books/9999");
    expect(res.status).toBe(404);
  });
});

describe("POST /books", () => {
  it("creates a book and returns 201", async () => {
    const res = await request(app)
      .post("/books")
      .send({ title: "New Book", author_id: 1 });
    expect(res.status).toBe(201);
    expect(res.body.title).toBe("New Book");
    expect(res.body.author_id).toBe(1);
  });

  it("returns 400 when title is missing", async () => {
    const res = await request(app).post("/books").send({ author_id: 1 });
    expect(res.status).toBe(400);
  });

  it("returns 400 when author_id is missing", async () => {
    const res = await request(app).post("/books").send({ title: "Orphan Book" });
    expect(res.status).toBe(400);
  });

  it("returns 400 when author does not exist", async () => {
    const res = await request(app)
      .post("/books")
      .send({ title: "Ghost Book", author_id: 9999 });
    expect(res.status).toBe(400);
  });
});

describe("PUT /books/:id", () => {
  it("updates a book", async () => {
    const created = await request(app)
      .post("/books")
      .send({ title: "Old Title", author_id: 1 });
    const id = created.body.id;

    const res = await request(app)
      .put(`/books/${id}`)
      .send({ title: "New Title", author_id: 1 });
    expect(res.status).toBe(200);
    expect(res.body.title).toBe("New Title");
  });

  it("returns 404 for non-existent book", async () => {
    const res = await request(app)
      .put("/books/9999")
      .send({ title: "Ghost", author_id: 1 });
    expect(res.status).toBe(404);
  });
});

describe("DELETE /books/:id", () => {
  it("deletes a book and returns 204", async () => {
    const created = await request(app)
      .post("/books")
      .send({ title: "To Delete", author_id: 1 });
    const id = created.body.id;

    const res = await request(app).delete(`/books/${id}`);
    expect(res.status).toBe(204);

    const check = await request(app).get(`/books/${id}`);
    expect(check.status).toBe(404);
  });

  it("returns 404 for non-existent book", async () => {
    const res = await request(app).delete("/books/9999");
    expect(res.status).toBe(404);
  });
});
