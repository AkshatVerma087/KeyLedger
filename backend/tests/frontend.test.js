import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import express from "express";
import request from "supertest";
import { errorHandler } from "../src/errors/errorHandler.js";
import { NotFoundError } from "../src/errors/AppError.js";
import { serveFrontend } from "../src/middleware/serveFrontend.js";

// A small build of our own, so the tests don't need the real one.
const INDEX = "<!doctype html><title>APILedger</title>";
let folder;
let app;

const appWith = (build) => {
  const server = express();
  server.use(serveFrontend(build));
  server.use(() => {
    throw new NotFoundError("Route not found");
  });
  server.use(errorHandler);
  return server;
};

beforeAll(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), "apiledger-build-"));
  fs.mkdirSync(path.join(folder, "assets"));
  fs.writeFileSync(path.join(folder, "index.html"), INDEX);
  fs.writeFileSync(path.join(folder, "assets", "index-abc.js"), "start();");
  app = appWith(folder);
});

afterAll(() => fs.rmSync(folder, { recursive: true }));

test.each(["/", "/logs?page=2", "/keys/0123456789abcdef01234567", "/no/such/page"])(
  "%s gives the React app, and the browser checks for a newer one",
  async (address) => {
    const res = await request(app).get(address);

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/text\/html/);
    expect(res.headers["cache-control"]).toBe("public, max-age=0");
    expect(res.text).toBe(INDEX);
  },
);

test("a file in assets is kept by the browser", async () => {
  const res = await request(app).get("/assets/index-abc.js");

  expect(res.status).toBe(200);
  expect(res.headers["content-type"]).toMatch(/javascript/);
  expect(res.headers["cache-control"]).toBe("public, max-age=31536000, immutable");
});

test("a missing file in assets gives a JSON 404, not the React app", async () => {
  const res = await request(app).get("/assets/old.js");

  expect(res.status).toBe(404);
  expect(res.body.error.code).toBe("NOT_FOUND");
});

test("a POST to a page gives a JSON 404", async () => {
  const res = await request(app).post("/logs");

  expect(res.status).toBe(404);
  expect(res.body.error.code).toBe("NOT_FOUND");
});

test("without a build, a page gives a JSON 404", async () => {
  const res = await request(appWith(path.join(folder, "missing"))).get("/");

  expect(res.status).toBe(404);
  expect(res.body.error.code).toBe("NOT_FOUND");
});
