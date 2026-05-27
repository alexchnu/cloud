const spec = {
  openapi: "3.0.3",
  info: {
    title: "Library REST API",
    version: "1.0.0",
    description:
      "CRUD REST service for a library database with three related tables: **Authors**, **Books**, and **Reviews**.\n\n" +
      "Built with TypeScript + Express. Supports embedded SQLite and external PostgreSQL via the `DATABASE_URL` environment variable.",
  },
  servers: [{ url: "/", description: "Current host" }],
  tags: [
    { name: "Authors", description: "Manage authors" },
    { name: "Books", description: "Manage books (linked to authors)" },
    { name: "Reviews", description: "Manage reviews (linked to books, rating 1–5)" },
  ],
  components: {
    schemas: {
      Author: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          name: { type: "string", example: "George Orwell" },
          bio: { type: "string", nullable: true, example: "English novelist and essayist" },
        },
      },
      AuthorInput: {
        type: "object",
        required: ["name"],
        properties: {
          name: { type: "string", example: "George Orwell" },
          bio: { type: "string", nullable: true, example: "English novelist and essayist" },
        },
      },
      Book: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          title: { type: "string", example: "1984" },
          author_id: { type: "integer", example: 1 },
          author_name: { type: "string", example: "George Orwell" },
        },
      },
      BookInput: {
        type: "object",
        required: ["title", "author_id"],
        properties: {
          title: { type: "string", example: "1984" },
          author_id: { type: "integer", example: 1 },
        },
      },
      Review: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          book_id: { type: "integer", example: 1 },
          rating: { type: "integer", minimum: 1, maximum: 5, example: 5 },
          comment: { type: "string", nullable: true, example: "A masterpiece of dystopian fiction" },
          book_title: { type: "string", example: "1984" },
        },
      },
      ReviewInput: {
        type: "object",
        required: ["book_id", "rating"],
        properties: {
          book_id: { type: "integer", example: 1 },
          rating: { type: "integer", minimum: 1, maximum: 5, example: 5 },
          comment: { type: "string", nullable: true, example: "A masterpiece of dystopian fiction" },
        },
      },
      Error: {
        type: "object",
        properties: {
          error: { type: "string", example: "Not found" },
        },
      },
    },
  },
  paths: {
    // ── Authors ─────────────────────────────────────────────────────────────
    "/authors": {
      get: {
        tags: ["Authors"],
        summary: "List all authors",
        responses: {
          "200": {
            description: "Array of authors",
            content: { "application/json": { schema: { type: "array", items: { $ref: "#/components/schemas/Author" } } } },
          },
        },
      },
      post: {
        tags: ["Authors"],
        summary: "Create a new author",
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/AuthorInput" } } },
        },
        responses: {
          "201": { description: "Author created", content: { "application/json": { schema: { $ref: "#/components/schemas/Author" } } } },
          "400": { description: "Validation error", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
    "/authors/{id}": {
      parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
      get: {
        tags: ["Authors"],
        summary: "Get author by ID",
        responses: {
          "200": { description: "Author found", content: { "application/json": { schema: { $ref: "#/components/schemas/Author" } } } },
          "404": { description: "Author not found", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
      put: {
        tags: ["Authors"],
        summary: "Update author",
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/AuthorInput" } } },
        },
        responses: {
          "200": { description: "Author updated", content: { "application/json": { schema: { $ref: "#/components/schemas/Author" } } } },
          "400": { description: "Validation error", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          "404": { description: "Author not found", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
      delete: {
        tags: ["Authors"],
        summary: "Delete author (cascades to books and reviews)",
        responses: {
          "204": { description: "Deleted" },
          "404": { description: "Author not found", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
    // ── Books ────────────────────────────────────────────────────────────────
    "/books": {
      get: {
        tags: ["Books"],
        summary: "List all books",
        responses: {
          "200": { description: "Array of books", content: { "application/json": { schema: { type: "array", items: { $ref: "#/components/schemas/Book" } } } } },
        },
      },
      post: {
        tags: ["Books"],
        summary: "Create a new book",
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/BookInput" } } },
        },
        responses: {
          "201": { description: "Book created", content: { "application/json": { schema: { $ref: "#/components/schemas/Book" } } } },
          "400": { description: "Validation error", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
    "/books/{id}": {
      parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
      get: {
        tags: ["Books"],
        summary: "Get book by ID",
        responses: {
          "200": { description: "Book found", content: { "application/json": { schema: { $ref: "#/components/schemas/Book" } } } },
          "404": { description: "Book not found", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
      put: {
        tags: ["Books"],
        summary: "Update book",
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/BookInput" } } },
        },
        responses: {
          "200": { description: "Book updated", content: { "application/json": { schema: { $ref: "#/components/schemas/Book" } } } },
          "400": { description: "Validation error", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          "404": { description: "Book not found", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
      delete: {
        tags: ["Books"],
        summary: "Delete book (cascades to reviews)",
        responses: {
          "204": { description: "Deleted" },
          "404": { description: "Book not found", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
    // ── Reviews ──────────────────────────────────────────────────────────────
    "/reviews": {
      get: {
        tags: ["Reviews"],
        summary: "List all reviews",
        responses: {
          "200": { description: "Array of reviews", content: { "application/json": { schema: { type: "array", items: { $ref: "#/components/schemas/Review" } } } } },
        },
      },
      post: {
        tags: ["Reviews"],
        summary: "Create a new review",
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/ReviewInput" } } },
        },
        responses: {
          "201": { description: "Review created", content: { "application/json": { schema: { $ref: "#/components/schemas/Review" } } } },
          "400": { description: "Validation error", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
    "/reviews/{id}": {
      parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
      get: {
        tags: ["Reviews"],
        summary: "Get review by ID",
        responses: {
          "200": { description: "Review found", content: { "application/json": { schema: { $ref: "#/components/schemas/Review" } } } },
          "404": { description: "Review not found", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
      put: {
        tags: ["Reviews"],
        summary: "Update review",
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/ReviewInput" } } },
        },
        responses: {
          "200": { description: "Review updated", content: { "application/json": { schema: { $ref: "#/components/schemas/Review" } } } },
          "400": { description: "Validation error", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          "404": { description: "Review not found", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
      delete: {
        tags: ["Reviews"],
        summary: "Delete review",
        responses: {
          "204": { description: "Deleted" },
          "404": { description: "Review not found", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
  },
};

export default spec;
