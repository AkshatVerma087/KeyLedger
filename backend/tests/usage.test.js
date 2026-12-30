import request from "supertest";
import { RequestLog } from "../src/models/requestLogModel.js";
import {
  DAY, ORIGIN, PASSWORD,
  app, callApi, createKey, moveTime, postApi, resetData, signupAgent, startApp, stopApp, useFakeDate, waitFor,
} from "./helpers.js";

const READ = "/v1/read/reports";
const WRITE = "/v1/write/reports";
const report = { location: "Pune", temperature: 24 };

beforeAll(startApp);
afterAll(stopApp);
beforeEach(resetData);

// Usage logs are saved after the response is sent.
const waitForLogCount = (count) => waitFor(async () => (await RequestLog.countDocuments({})) === count);

const utcDay = (offsetDays = 0) => new Date(Date.now() + offsetDays * DAY).toISOString().slice(0, 10);

// The request log model's `default: Date.now` holds the real Date.now (Mongoose
// kept the function before Jest faked Date), so logs always get the real time.
// To spread logs over days, the test moves the newest logs to the fake date.
async function moveNewestLogsToNow(count) {
  const newest = await RequestLog.find({}).sort({ _id: -1 }).limit(count);
  await RequestLog.updateMany({ _id: { $in: newest.map((log) => log._id) } }, { createdAt: new Date() });
}

// Moving fake time by days expires the 10-minute access cookie, so log in again.
async function relogin(agent, username) {
  const res = await agent.post("/api/auth/login").set("Origin", ORIGIN).send({ username, password: PASSWORD });
  expect(res.status).toBe(200);
}

describe("usage logs", () => {
  test("are saved for keyed requests, including blocked ones, but not for an unknown key", async () => {
    const { agent } = await signupAgent();
    const { key, fullKey } = await createKey(agent, { scopes: ["read"], limitPerMinute: 2 });

    await callApi("al_live_unknown", READ);
    await callApi(fullKey, READ);
    await callApi(fullKey, READ);
    await callApi(fullKey, READ); // 429
    await postApi(fullKey, WRITE, report); // 403
    await agent.post(`/api/keys/${key.id}/revoke`).set("Origin", ORIGIN);
    await callApi(fullKey, READ); // 401 revoked

    await waitForLogCount(5);
    const logs = await RequestLog.find({}).sort({ createdAt: 1 });
    expect(logs.map((log) => log.status).sort()).toEqual([200, 200, 401, 403, 429]);
    expect(logs.every((log) => String(log.keyId) === key.id)).toBe(true);
    expect(logs.every((log) => !log.path.includes("?"))).toBe(true);
  });

  test("lastUsedAt is set by a successful request, not by a blocked one", async () => {
    const { agent } = await signupAgent();
    const { fullKey } = await createKey(agent, { scopes: ["read"] });
    const lastUsed = async () => (await agent.get("/api/keys")).body.keys[0].lastUsedAt;

    await postApi(fullKey, WRITE, report); // 403
    await waitForLogCount(1);
    expect(await lastUsed()).toBeFalsy();

    await callApi(fullKey, READ);
    await waitFor(lastUsed);
  });

  test("request logs are deleted by MongoDB after 30 days (TTL index)", async () => {
    await RequestLog.syncIndexes();
    const indexes = await RequestLog.collection.indexes();

    const ttl = indexes.find((index) => index.key.createdAt === 1 && "expireAfterSeconds" in index);
    expect(ttl.expireAfterSeconds).toBe(30 * 24 * 60 * 60);
  });
});

describe("GET /api/usage", () => {
  test("totals, blocked, average latency, by key and by day, with the date range applied", async () => {
    useFakeDate();
    const { agent, username } = await signupAgent();
    const travel = await createKey(agent, { name: "Travel app", scopes: ["read"] });
    const farm = await createKey(agent, { name: "Farm app", scopes: ["read"] });
    const day0 = utcDay();

    // Day 0: Travel 2 accepted, 1 blocked.
    await callApi(travel.fullKey, READ);
    await callApi(travel.fullKey, READ);
    await postApi(travel.fullKey, WRITE, report);
    await waitForLogCount(3);
    await moveNewestLogsToNow(3);
    // Day 1: Farm 1 accepted.
    moveTime(DAY);
    const day1 = utcDay();
    await callApi(farm.fullKey, READ);
    await waitForLogCount(4);
    await moveNewestLogsToNow(1);
    // Day 3: Travel 1 accepted, Farm 1 blocked.
    moveTime(2 * DAY);
    const day3 = utcDay();
    await callApi(travel.fullKey, READ);
    await postApi(farm.fullKey, WRITE, report);
    await waitForLogCount(6);
    await moveNewestLogsToNow(2);

    await relogin(agent, username);
    const res = await agent.get("/api/usage?days=7");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ total: 6, blocked: 2 });
    expect(typeof res.body.averageLatencyMs).toBe("number");
    expect(res.body.byKey).toEqual([
      { keyId: travel.key.id, name: "Travel app", total: 4, blocked: 1 },
      { keyId: farm.key.id, name: "Farm app", total: 2, blocked: 1 },
    ]);

    expect(res.body.byDay).toHaveLength(7);
    expect(res.body.byDay.at(-1).date).toBe(day3);
    const byDate = Object.fromEntries(res.body.byDay.map((d) => [d.date, d]));
    expect(byDate[day0]).toEqual({ date: day0, accepted: 2, blocked: 1 });
    expect(byDate[day1]).toEqual({ date: day1, accepted: 1, blocked: 0 });
    expect(byDate[day3]).toEqual({ date: day3, accepted: 1, blocked: 1 });
    expect(res.body.byDay.filter((d) => d.accepted + d.blocked === 0)).toHaveLength(4);

    // Five days later, a 7-day range no longer includes days 0 and 1.
    moveTime(5 * DAY);
    await relogin(agent, username);
    const week = await agent.get("/api/usage?days=7");
    expect(week.body).toMatchObject({ total: 2, blocked: 1 });

    const fortnight = await agent.get("/api/usage?days=14");
    expect(fortnight.body).toMatchObject({ total: 6, blocked: 2 });
    expect(fortnight.body.byDay).toHaveLength(14);

    const month = await agent.get("/api/usage?days=30");
    expect(month.body.byDay).toHaveLength(30);
  });

  test("defaults to 7 days, and an owner with no requests gets zeros", async () => {
    const { agent } = await signupAgent();

    const res = await agent.get("/api/usage");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ total: 0, blocked: 0, averageLatencyMs: 0, byKey: [] });
    expect(res.body.byDay).toHaveLength(7);
  });

  test.each(["5", "abc", "0"])("days=%s gives 400", async (days) => {
    const { agent } = await signupAgent();

    const res = await agent.get(`/api/usage?days=${days}`);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_FAILED");
  });

  test("needs a login", async () => {
    expect((await request(app).get("/api/usage")).status).toBe(401);
  });
});

describe("GET /api/logs", () => {
  test("pages 20 at a time, newest first, and filters by result and key", async () => {
    const { agent } = await signupAgent();
    const main = await createKey(agent, { scopes: ["read"] });
    const second = await createKey(agent, { scopes: ["read"] });
    for (let i = 0; i < 23; i++) await callApi(main.fullKey, READ);
    await postApi(main.fullKey, WRITE, report);
    await postApi(main.fullKey, WRITE, report);
    await callApi(second.fullKey, READ);
    await waitForLogCount(26);

    const page1 = await agent.get("/api/logs");
    expect(page1.status).toBe(200);
    expect(page1.body.logs).toHaveLength(20);
    expect(page1.body).toMatchObject({ page: 1, totalPages: 2 });
    const times = page1.body.logs.map((log) => new Date(log.createdAt).getTime());
    expect(times).toEqual([...times].sort((a, b) => b - a));
    expect(Object.keys(page1.body.logs[0]).sort()).toEqual(
      ["createdAt", "id", "keyId", "latencyMs", "method", "path", "status"],
    );

    const page2 = await agent.get("/api/logs?page=2");
    expect(page2.body.logs).toHaveLength(6);

    const blocked = await agent.get("/api/logs?result=blocked");
    expect(blocked.body.logs.map((log) => log.status)).toEqual([403, 403]);

    const accepted = await agent.get("/api/logs?result=accepted");
    expect(accepted.body.logs.every((log) => log.status === 200)).toBe(true);
    expect(accepted.body.totalPages).toBe(2);

    const byKey = await agent.get(`/api/logs?keyId=${second.key.id}`);
    expect(byKey.body.logs).toHaveLength(1);
    expect(byKey.body.logs[0].keyId).toBe(second.key.id);
  });

  test.each([
    ["an invalid keyId", "keyId=xyz"],
    ["an unknown result", "result=maybe"],
    ["page 0", "page=0"],
    ["an unknown field", "sort=asc"],
  ])("%s gives 400", async (_, query) => {
    const { agent } = await signupAgent();

    expect((await agent.get(`/api/logs?${query}`)).status).toBe(400);
  });

  test("an owner sees only their own logs and usage", async () => {
    const owner = await signupAgent();
    const other = await signupAgent();
    const { fullKey, key } = await createKey(owner.agent, { scopes: ["read"] });
    await callApi(fullKey, READ);
    await waitForLogCount(1);

    const logs = await other.agent.get("/api/logs");
    const byKey = await other.agent.get(`/api/logs?keyId=${key.id}`);
    const usage = await other.agent.get("/api/usage");

    expect(logs.body.logs).toEqual([]);
    expect(byKey.body.logs).toEqual([]);
    expect(usage.body.total).toBe(0);
  });
});
