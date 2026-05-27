import express from "express";
import swaggerUi from "swagger-ui-express";
import authorsRouter from "./routes/authors";
import booksRouter from "./routes/books";
import reviewsRouter from "./routes/reviews";
import openApiSpec from "./docs/openapi";

const app = express();

app.use(express.json());

app.get("/health", (_req, res) => res.json({ status: "ok" }));

app.use("/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));
app.get("/openapi.json", (_req, res) => res.json(openApiSpec));

app.use("/authors", authorsRouter);
app.use("/books", booksRouter);
app.use("/reviews", reviewsRouter);

app.use((_req, res) => res.status(404).json({ error: "Not found" }));

export default app;
