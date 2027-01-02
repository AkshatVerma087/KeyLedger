import path from "node:path";
import express from "express";
import { NotFoundError } from "../errors/AppError.js";

// Serves the React build. Register it after /api and /v1.
// Without a build, for example in development, requests fall through to the
// JSON 404.
export function serveFrontend(folder) {
  const router = express.Router();
  const files = express.static(folder, { redirect: false });

  // Vite puts a hash in these names, so a file never changes.
  router.use(
    "/assets",
    express.static(path.join(folder, "assets"), {
      immutable: true,
      maxAge: "1y",
      index: false,
      redirect: false,
    }),
    // A missing script must not get index.html as its answer.
    () => {
      throw new NotFoundError("File not found");
    },
  );

  router.use(files);

  // Any other address is a page of the app. React Router shows it, or its own
  // 404 page.
  router.get("/{*page}", (req, res, next) => {
    req.url = "/index.html";
    files(req, res, next);
  });

  return router;
}
