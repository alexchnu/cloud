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

describe("GET /authors", () => {
  it("returns 200 with a list of authors", async () => {
    const res = await request(app).get("/authors");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it("each author has id, name, bio fields", async () => {
    const res = await request(app).get("/authors");
    const author = res.body[0];
    expect(author).toHaveProperty("id");
    expect(author).toHaveProperty("name");
    expect(author).toHaveProperty("bio");
  });
});

describe("GET /authors/:id", () => {
  it("returns 200 with the author", async () => {
    const res = await request(app).get("/authors/1");
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(1);
  });

  it("returns 404 for non-existent author", async () => {
    const res = await request(app).get("/authors/9999");
    expect(res.status).toBe(404);
  });
});

describe("POST /authors", () => {
  it("creates a new author and returns 201", async () => {
    const res = await request(app)
      .post("/authors")
      .send({ name: "Test Author", bio: "A test bio" });
    expect(res.status).toBe(201);
    expect(res.body.name).toBe("Test Author");
    expect(res.body.bio).toBe("A test bio");
    expect(res.body.id).toBeDefined();
  });

  it("returns 400 when name is missing", async () => {
    const res = await request(app).post("/authors").send({ bio: "No name" });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/name/i);
  });
});

describe("PUT /authors/:id", () => {
  it("updates an existing author", async () => {
    const created = await request(app)
      .post("/authors")
      .send({ name: "Before Update", bio: null });
    const id = created.body.id;

    const res = await request(app)
      .put(`/authors/${id}`)
      .send({ name: "After Update", bio: "Updated bio" });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe("After Update");
    expect(res.body.bio).toBe("Updated bio");
  });

  it("returns 404 for non-existent author", async () => {
    const res = await request(app)
      .put("/authors/9999")
      .send({ name: "Ghost" });
    expect(res.status).toBe(404);
  });
});

describe("DELETE /authors/:id", () => {
  it("deletes an author and returns 204", async () => {
    const created = await request(app)
      .post("/authors")
      .send({ name: "To Delete" });
    const id = created.body.id;

    const res = await request(app).delete(`/authors/${id}`);
    expect(res.status).toBe(204);

    const check = await request(app).get(`/authors/${id}`);
    expect(check.status).toBe(404);
  });

  it("returns 404 for non-existent author", async () => {
    const res = await request(app).delete("/authors/9999");
    expect(res.status).toBe(404);
  });
});
