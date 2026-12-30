// Captures the app's real Pino output. The pino module is replaced by a thin
// wrapper that calls the real pino with the app's own options plus an
// in-memory destination, so the app logger and every child logger made from
// it write their normal JSON lines into `lines`.
import { jest } from "@jest/globals";
import { createRequire } from "node:module";

const realPino = createRequire(import.meta.url)("pino");
const lines = [];
const destination = { write: (line) => lines.push(line) };

jest.unstable_mockModule("pino", () => {
  const pino = (options) => realPino(options, destination);
  Object.assign(pino, realPino);
  return { default: pino };
});

// setupEnv.js sets "silent"; this file needs the request lines.
process.env.LOG_LEVEL = "debug";

const { default: request } = await import("supertest");
const { logger } = await import("../src/logger/logger.js");
const helpers = await import("./helpers.js");
const { ORIGIN, PASSWORD, app, callApi, cookieFrom, createKey, resetData, startApp, stopApp, waitFor } = helpers;

const parsed = () => lines.map((line) => JSON.parse(line));

beforeAll(startApp);
afterAll(stopApp);
beforeEach(async () => {
  await resetData();
  lines.length = 0;
});

test("the capture receives the app logger's real JSON lines, child loggers included", () => {
  logger.info({ step: "parent" }, "parent line");
  logger.child({ component: "child-test" }).warn("child line");

  const [parent, child] = parsed();
  expect(parent).toMatchObject({ msg: "parent line", step: "parent", service: "APILedger", level: 30 });
  expect(child).toMatchObject({ msg: "child line", component: "child-test", service: "APILedger", level: 40 });
});

test("no password, cookie, token or API key appears in any log line", async () => {
  const username = "log_user";
  const wrongPassword = "wrong-password-99";
  const agent = request.agent(app);
  const secrets = [PASSWORD, wrongPassword];

  const signup = await agent.post("/api/auth/signup").set("Origin", ORIGIN).send({ username, password: PASSWORD });
  const login = await agent.post("/api/auth/login").set("Origin", ORIGIN).send({ username, password: PASSWORD });
  await request(app).post("/api/auth/login").set("Origin", ORIGIN).send({ username, password: wrongPassword });
  const refresh = await agent.post("/api/auth/refresh").set("Origin", ORIGIN);
  const { fullKey } = await createKey(agent);
  await callApi(fullKey, "/v1/read/reports");

  for (const res of [signup, login, refresh]) {
    secrets.push(cookieFrom(res, "access_token"), cookieFrom(res, "refresh_token"));
  }
  secrets.push(fullKey);

  expect(signup.status).toBe(201);
  expect(refresh.status).toBe(204);
  expect(secrets.every(Boolean)).toBe(true);

  await waitFor(() => parsed().some((line) => line.path === "/v1/read/reports"));

  const output = lines.join("");
  for (const secret of secrets) {
    expect(output).not.toContain(secret);
  }
});

test("request lines have the request ID, method, path without query, status and duration", async () => {
  const res = await request(app).get("/api/health?verbose=1&token=abc");

  await waitFor(() => parsed().some((line) => line.requestId === res.headers["x-request-id"]));
  const line = parsed().find((entry) => entry.requestId === res.headers["x-request-id"]);

  expect(line).toMatchObject({ method: "GET", path: "/api/health", status: 200 });
  expect(typeof line.latencyMs).toBe("number");
  expect(JSON.stringify(line)).not.toContain("token=abc");
  expect(line).not.toHaveProperty("headers");
  expect(line).not.toHaveProperty("body");
});
