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

describe("GET /reviews", () => {
  it("returns 200 with a list of reviews", async () => {
    const res = await request(app).get("/reviews");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it("includes book_title in each review", async () => {
    const res = await request(app).get("/reviews");
    expect(res.body[0]).toHaveProperty("book_title");
  });
});

describe("GET /reviews/:id", () => {
  it("returns 200 with the review", async () => {
    const res = await request(app).get("/reviews/1");
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(1);
  });

  it("returns 404 for non-existent review", async () => {
    const res = await request(app).get("/reviews/9999");
    expect(res.status).toBe(404);
  });
});

describe("POST /reviews", () => {
  it("creates a review and returns 201", async () => {
    const res = await request(app)
      .post("/reviews")
      .send({ book_id: 1, rating: 5, comment: "Great!" });
    expect(res.status).toBe(201);
    expect(res.body.rating).toBe(5);
    expect(res.body.comment).toBe("Great!");
  });

  it("returns 400 when rating is out of range", async () => {
    const res = await request(app)
      .post("/reviews")
      .send({ book_id: 1, rating: 6, comment: "Too high" });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/rating/i);
  });

  it("returns 400 when rating is below range", async () => {
    const res = await request(app)
      .post("/reviews")
      .send({ book_id: 1, rating: 0 });
    expect(res.status).toBe(400);
  });

  it("returns 400 when book_id is missing", async () => {
    const res = await request(app).post("/reviews").send({ rating: 4 });
    expect(res.status).toBe(400);
  });

  it("returns 400 when book does not exist", async () => {
    const res = await request(app)
      .post("/reviews")
      .send({ book_id: 9999, rating: 3 });
    expect(res.status).toBe(400);
  });
});

describe("PUT /reviews/:id", () => {
  it("updates a review", async () => {
    const created = await request(app)
      .post("/reviews")
      .send({ book_id: 1, rating: 3, comment: "Meh" });
    const id = created.body.id;

    const res = await request(app)
      .put(`/reviews/${id}`)
      .send({ book_id: 1, rating: 5, comment: "Amazing on reflection" });
    expect(res.status).toBe(200);
    expect(res.body.rating).toBe(5);
    expect(res.body.comment).toBe("Amazing on reflection");
  });

  it("returns 404 for non-existent review", async () => {
    const res = await request(app)
      .put("/reviews/9999")
      .send({ book_id: 1, rating: 5 });
    expect(res.status).toBe(404);
  });
});

describe("DELETE /reviews/:id", () => {
  it("deletes a review and returns 204", async () => {
    const created = await request(app)
      .post("/reviews")
      .send({ book_id: 1, rating: 2, comment: "To delete" });
    const id = created.body.id;

    const res = await request(app).delete(`/reviews/${id}`);
    expect(res.status).toBe(204);

    const check = await request(app).get(`/reviews/${id}`);
    expect(check.status).toBe(404);
  });

  it("returns 404 for non-existent review", async () => {
    const res = await request(app).delete("/reviews/9999");
    expect(res.status).toBe(404);
  });
});
