import request from "supertest";
import {
  DAY, HOUR, MINUTE, ORIGIN, SECOND,
  app, callApi, createKey, moveTime, postApi, resetData, signupAgent, startApp, stopApp, useFakeDate,
} from "./helpers.js";

const READ = "/v1/read/reports";
const WRITE = "/v1/write/reports";
const report = { location: "Pune", temperature: 24 };

beforeAll(startApp);
afterAll(stopApp);
beforeEach(resetData);

const rotate = (agent, id) => agent.post(`/api/keys/${id}/rotate`).set("Origin", ORIGIN);
const revoke = (agent, id) => agent.post(`/api/keys/${id}/revoke`).set("Origin", ORIGIN);
const endOld = (agent, id) => agent.delete(`/api/keys/${id}/previous`).set("Origin", ORIGIN);

async function expectKeyError(res, status, code) {
  expect(res.status).toBe(status);
  expect(res.body.error.code).toBe(code);
}

describe("creating and listing keys", () => {
  test("create returns the full key once; the list never shows it or any hash", async () => {
    const { agent } = await signupAgent();

    const { key, fullKey } = await createKey(agent, { name: "Travel app", scopes: ["read"], limitPerMinute: 60 });

    expect(fullKey).toMatch(/^al_live_/);
    expect(key).toMatchObject({ name: "Travel app", scopes: ["read"], limitPerMinute: 60, status: "active" });
    expect(key.prefix).toBe(fullKey.slice(0, 12));

    const list = await agent.get("/api/keys");
    expect(list.status).toBe(200);
    expect(list.body.keys).toHaveLength(1);
    expect(JSON.stringify(list.body)).not.toContain(fullKey);
    expect(JSON.stringify(list.body)).not.toMatch(/hash|fullKey/i);
  });

  test.each([
    ["an empty name", { name: "" }],
    ["no scopes", { scopes: [] }],
    ["an unknown scope", { scopes: ["admin"] }],
    ["a limit of 0", { limitPerMinute: 0 }],
    ["a limit over 1000", { limitPerMinute: 1001 }],
    ["an expiry in the past", { expiresAt: "2000-01-01T00:00:00.000Z" }],
    ["an unknown field", { owner: "someone-else" }],
  ])("rejects %s with 400", async (_, overrides) => {
    const { agent } = await signupAgent();

    const res = await agent
      .post("/api/keys")
      .set("Origin", ORIGIN)
      .send({ name: "Key", scopes: ["read"], limitPerMinute: 10, ...overrides });

    await expectKeyError(res, 400, "VALIDATION_FAILED");
  });
});

describe("key errors", () => {
  test("no Authorization header gives 401 MISSING_KEY", async () => {
    await expectKeyError(await request(app).get(READ), 401, "MISSING_KEY");
  });

  test("a header that isn't Bearer gives 401 MISSING_KEY", async () => {
    await expectKeyError(await request(app).get(READ).set("Authorization", "Basic abc"), 401, "MISSING_KEY");
  });

  test("an unknown key gives 401 INVALID_KEY", async () => {
    await expectKeyError(await callApi("al_live_not-a-real-key", READ), 401, "INVALID_KEY");
  });

  test("a revoked key fails on the very next request", async () => {
    const { agent } = await signupAgent();
    const { key, fullKey } = await createKey(agent);
    expect((await callApi(fullKey, READ)).status).toBe(200);

    const res = await revoke(agent, key.id);
    expect(res.status).toBe(200);
    expect(res.body.key.status).toBe("revoked");

    await expectKeyError(await callApi(fullKey, READ), 401, "KEY_REVOKED");
  });

  test("a key past its expiry gives 401 KEY_EXPIRED", async () => {
    useFakeDate();
    const { agent } = await signupAgent();
    const { fullKey } = await createKey(agent, { expiresAt: new Date(Date.now() + HOUR).toISOString() });
    expect((await callApi(fullKey, READ)).status).toBe(200);

    moveTime(HOUR + SECOND);

    await expectKeyError(await callApi(fullKey, READ), 401, "KEY_EXPIRED");
  });

  test("a read-only key can't write: 403 SCOPE_NOT_ALLOWED", async () => {
    const { agent } = await signupAgent();
    const { fullKey } = await createKey(agent, { scopes: ["read"] });

    await expectKeyError(await postApi(fullKey, WRITE, report), 403, "SCOPE_NOT_ALLOWED");
  });

  test("a write-only key can't read: 403 SCOPE_NOT_ALLOWED", async () => {
    const { agent } = await signupAgent();
    const { fullKey } = await createKey(agent, { scopes: ["write"] });

    await expectKeyError(await callApi(fullKey, READ), 403, "SCOPE_NOT_ALLOWED");
  });
});

describe("rotation", () => {
  test("the old key keeps working for 24 hours, then gives KEY_EXPIRED", async () => {
    useFakeDate();
    const { agent } = await signupAgent();
    const { key, fullKey: oldKey } = await createKey(agent);

    const res = await rotate(agent, key.id);
    const newKey = res.body.fullKey;

    expect(res.status).toBe(200);
    expect(newKey).not.toBe(oldKey);
    expect(new Date(res.body.key.previousKeyExpiresAt).getTime()).toBe(Date.now() + DAY);
    expect((await callApi(oldKey, READ)).status).toBe(200);
    expect((await callApi(newKey, READ)).status).toBe(200);

    moveTime(DAY - MINUTE);
    expect((await callApi(oldKey, READ)).status).toBe(200);

    moveTime(2 * MINUTE);
    await expectKeyError(await callApi(oldKey, READ), 401, "KEY_EXPIRED");
    expect((await callApi(newKey, READ)).status).toBe(200);
  });

  test("rotating again stops the older key", async () => {
    const { agent } = await signupAgent();
    const { key, fullKey: first } = await createKey(agent);
    const second = (await rotate(agent, key.id)).body.fullKey;

    const third = (await rotate(agent, key.id)).body.fullKey;

    await expectKeyError(await callApi(first, READ), 401, "INVALID_KEY");
    expect((await callApi(second, READ)).status).toBe(200);
    expect((await callApi(third, READ)).status).toBe(200);
  });

  test("'End old key now' stops only the old key", async () => {
    const { agent } = await signupAgent();
    const { key, fullKey: oldKey } = await createKey(agent);
    const newKey = (await rotate(agent, key.id)).body.fullKey;

    const res = await endOld(agent, key.id);

    expect(res.status).toBe(204);
    await expectKeyError(await callApi(oldKey, READ), 401, "INVALID_KEY");
    expect((await callApi(newKey, READ)).status).toBe(200);
  });

  test("revoking a rotated key stops both the old and the new key", async () => {
    const { agent } = await signupAgent();
    const { key, fullKey: oldKey } = await createKey(agent);
    const newKey = (await rotate(agent, key.id)).body.fullKey;

    await revoke(agent, key.id);

    expect((await callApi(oldKey, READ)).status).toBe(401);
    await expectKeyError(await callApi(newKey, READ), 401, "KEY_REVOKED");
  });

  test("rotating a revoked key gives 409 KEY_NOT_ACTIVE", async () => {
    const { agent } = await signupAgent();
    const { key } = await createKey(agent);
    await revoke(agent, key.id);

    await expectKeyError(await rotate(agent, key.id), 409, "KEY_NOT_ACTIVE");
  });
});

describe("owner isolation", () => {
  test("another owner's key gives 404 on revoke, rotate and end-old-key, and stays working", async () => {
    const owner = await signupAgent();
    const other = await signupAgent();
    const { key, fullKey } = await createKey(owner.agent);

    await expectKeyError(await revoke(other.agent, key.id), 404, "NOT_FOUND");
    await expectKeyError(await rotate(other.agent, key.id), 404, "NOT_FOUND");
    await expectKeyError(await endOld(other.agent, key.id), 404, "NOT_FOUND");

    expect((await callApi(fullKey, READ)).status).toBe(200);
  });

  test("the list shows only your own keys", async () => {
    const owner = await signupAgent();
    const other = await signupAgent();
    await createKey(owner.agent, { name: "Mine" });
    await createKey(other.agent, { name: "Theirs" });

    const res = await owner.agent.get("/api/keys");

    expect(res.body.keys.map((key) => key.name)).toEqual(["Mine"]);
  });

  test("key routes need a login", async () => {
    expect((await request(app).get("/api/keys")).status).toBe(401);
  });
});
