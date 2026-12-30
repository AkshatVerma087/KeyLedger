import { jest } from "@jest/globals";
import request from "supertest";
import { User } from "../src/models/userModel.js";
import { ORIGIN, PASSWORD, app, resetData, signupAgent, startApp, stopApp } from "./helpers.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

beforeAll(startApp);
afterAll(stopApp);
beforeEach(resetData);
afterEach(() => jest.restoreAllMocks());

describe("unknown routes", () => {
  test.each(["/api/does-not-exist", "/v1/does-not-exist"])("%s gives a JSON 404", async (path) => {
    const res = await request(app).get(path);

    expect(res.status).toBe(404);
    expect(res.headers["content-type"]).toMatch(/application\/json/);
    expect(res.body.error).toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("request bodies", () => {
  test("invalid JSON gives 400 INVALID_JSON", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .set("Origin", ORIGIN)
      .set("Content-Type", "application/json")
      .send("{not json");

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("INVALID_JSON");
  });

  test("a body over 10 kB gives 413 PAYLOAD_TOO_LARGE", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .set("Origin", ORIGIN)
      .send({ username: "a".repeat(11 * 1024), password: PASSWORD });

    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe("PAYLOAD_TOO_LARGE");
  });

  test("an unknown field gives 400 VALIDATION_FAILED with errors", async () => {
    const res = await request(app)
      .post("/api/auth/signup")
      .set("Origin", ORIGIN)
      .send({ username: "new_user", password: PASSWORD, isAdmin: true });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_FAILED");
    expect(Array.isArray(res.body.error.errors)).toBe(true);
    expect(res.body.error.errors.length).toBeGreaterThan(0);
  });
});

test("an invalid MongoDB id gives 404 NOT_FOUND", async () => {
  const { agent } = await signupAgent();

  const res = await agent.post("/api/keys/not-an-id/revoke").set("Origin", ORIGIN);

  expect(res.status).toBe(404);
  expect(res.body.error.code).toBe("NOT_FOUND");
});

test("a 500 shows only a generic message and the request ID", async () => {
  jest.spyOn(User, "findOne").mockImplementation(() => {
    throw new Error("secret-db-detail at mongodb://admin:hunter2@db");
  });

  const res = await request(app)
    .post("/api/auth/login")
    .set("Origin", ORIGIN)
    .send({ username: "someone", password: PASSWORD });

  expect(res.status).toBe(500);
  expect(res.body).toEqual({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "Something went wrong",
      requestId: res.headers["x-request-id"],
    },
  });
  expect(res.text).not.toMatch(/secret-db-detail|hunter2|stack|at /);
});

describe("request ID", () => {
  test("every response has an X-Request-Id, and it differs per request", async () => {
    const first = await request(app).get("/api/health");
    const second = await request(app).get("/api/health");

    expect(first.headers["x-request-id"]).toMatch(UUID);
    expect(second.headers["x-request-id"]).toMatch(UUID);
    expect(first.headers["x-request-id"]).not.toBe(second.headers["x-request-id"]);
  });

  test("an incoming X-Request-Id is ignored", async () => {
    const res = await request(app).get("/api/health").set("X-Request-Id", "client-chosen-id");

    expect(res.headers["x-request-id"]).not.toBe("client-chosen-id");
    expect(res.headers["x-request-id"]).toMatch(UUID);
  });

  test("an error body carries the same request ID as the header", async () => {
    const res = await request(app).get("/api/does-not-exist");

    expect(res.body.error.requestId).toBe(res.headers["x-request-id"]);
  });
});

describe("Origin check on /api", () => {
  test("a POST without Origin gives 403 BAD_ORIGIN", async () => {
    const res = await request(app).post("/api/auth/login").send({ username: "someone", password: PASSWORD });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("BAD_ORIGIN");
  });

  test("a POST from another origin gives 403 BAD_ORIGIN", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .set("Origin", "https://evil.example")
      .send({ username: "someone", password: PASSWORD });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("BAD_ORIGIN");
  });

  test("a GET without Origin is allowed", async () => {
    const res = await request(app).get("/api/health");

    expect(res.status).toBe(200);
  });
});
