import { jest } from "@jest/globals";
import mongoose from "mongoose";
import request from "supertest";
import { app } from "../src/app.js";
import { config } from "../src/config/config.js";
import { connectDatabase, disconnectDatabase } from "../src/database/database.js";
import { connectRedis, redis } from "../src/database/redis.js";
import { TEST_REDIS_URL } from "./testConfig.js";

export const ORIGIN = "http://localhost:5173";
export const PASSWORD = "correct-horse-12";

// ---- App lifecycle ----

export async function startApp() {
  if (config.redis.url !== TEST_REDIS_URL) {
    throw new Error(`Refusing to run: REDIS_URL is ${config.redis.url}, not the test Redis.`);
  }
  await connectDatabase();
  if (!redis.isOpen) await connectRedis();
  await mongoose.connection.syncIndexes();
}

export async function stopApp() {
  jest.useRealTimers();
  jest.restoreAllMocks();
  if (redis.isOpen) await redis.close();
  await disconnectDatabase();
}

export async function resetData() {
  jest.useRealTimers();
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
  await redis.flushDb();
}

// ---- Fake time ----
// Only Date is faked. Timers stay real so MongoDB, Redis, Supertest and
// bcrypt keep working. Time starts at the real current time and only moves
// forward, because MongoDB's TTL cleanup uses the real clock.

const REAL_TIMERS = [
  "hrtime", "nextTick", "performance", "queueMicrotask",
  "requestAnimationFrame", "cancelAnimationFrame",
  "requestIdleCallback", "cancelIdleCallback",
  "setImmediate", "clearImmediate", "setInterval", "clearInterval",
  "setTimeout", "clearTimeout",
];

export function useFakeDate() {
  jest.useFakeTimers({ doNotFake: REAL_TIMERS, now: Date.now() });
}

export function moveTime(ms) {
  if (ms < 0) throw new Error("moveTime only moves forward");
  jest.setSystemTime(Date.now() + ms);
}

export const SECOND = 1000;
export const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

// ---- Users and cookies ----

let counter = 0;
export const uniqueName = (base = "user") => `${base}_${++counter}_${Math.random().toString(36).slice(2, 6)}`;

// Reads one cookie's value from Set-Cookie, so a test can send it by hand.
// The Supertest agent drops cookies it thinks have expired.
export function cookieFrom(res, name) {
  const line = (res.headers["set-cookie"] ?? []).find((cookie) => cookie.startsWith(`${name}=`));
  return line ? decodeURIComponent(line.split(";")[0].slice(name.length + 1)) : undefined;
}

export async function signupAgent(username = uniqueName()) {
  const agent = request.agent(app);
  const res = await agent.post("/api/auth/signup").set("Origin", ORIGIN).send({ username, password: PASSWORD });
  if (res.status !== 201) throw new Error(`Signup failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { agent, res, username, user: res.body.user };
}

// ---- API keys ----

export async function createKey(agent, overrides = {}) {
  const res = await agent
    .post("/api/keys")
    .set("Origin", ORIGIN)
    .send({ name: "Test key", scopes: ["read", "write"], limitPerMinute: 100, ...overrides });
  if (res.status !== 201) throw new Error(`Key creation failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { key: res.body.key, fullKey: res.body.fullKey };
}

export const callApi = (fullKey, path) => request(app).get(path).set("Authorization", `Bearer ${fullKey}`);

export const postApi = (fullKey, path, body) =>
  request(app).post(path).set("Authorization", `Bearer ${fullKey}`).send(body);

// ---- Waiting and mocks ----

// Usage logs are saved after the response is sent, so wait for them.
export async function waitFor(check, { timeout = 3000, interval = 20 } = {}) {
  const end = performance.now() + timeout;
  for (;;) {
    const value = await check();
    if (value) return value;
    if (performance.now() > end) throw new Error("waitFor timed out");
    await new Promise((resolve) => setTimeout(resolve, interval));
  }
}

// Replaces fetch so no test reaches the real Open-Meteo.
export function mockOpenMeteo({ temperature = 21.5, windSpeed = 3.2 } = {}) {
  return jest.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
    if (!String(url).startsWith("https://api.open-meteo.com/")) {
      throw new Error(`Unexpected network call: ${url}`);
    }
    return new Response(
      JSON.stringify({ current: { temperature_2m: temperature, wind_speed_10m: windSpeed } }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  });
}

export { app, redis };
