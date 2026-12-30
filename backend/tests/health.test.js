import request from "supertest";
import { app, redis, startApp, stopApp } from "./helpers.js";
import { config } from "../src/config/config.js";
import { TEST_REDIS_URL } from "./testConfig.js";

beforeAll(startApp);
afterAll(stopApp);

test("GET /api/health reports the database as connected", async () => {
  const res = await request(app).get("/api/health");

  expect(res.status).toBe(200);
  expect(res.body).toEqual({ status: "ok", database: "connected" });
});

test("the app uses the Docker test Redis, not the one in .env", async () => {
  expect(config.redis.url).toBe(TEST_REDIS_URL);
  expect(await redis.ping()).toBe("PONG");
});
