import {
  ORIGIN, SECOND,
  callApi, createKey, moveTime, postApi, redis, resetData, signupAgent, startApp, stopApp, useFakeDate,
} from "./helpers.js";

const READ = "/v1/read/reports";

beforeAll(startApp);
afterAll(stopApp);
beforeEach(resetData);

async function keyWithLimit(limitPerMinute, scopes = ["read", "write"]) {
  const { agent } = await signupAgent();
  const { key, fullKey } = await createKey(agent, { limitPerMinute, scopes });
  return { agent, key, fullKey };
}

test("with a limit of 3, the 4th request in a minute gives 429 RATE_LIMITED with Retry-After", async () => {
  const { fullKey } = await keyWithLimit(3);

  for (const remaining of ["2", "1", "0"]) {
    const res = await callApi(fullKey, READ);
    expect(res.status).toBe(200);
    expect(res.headers["x-ratelimit-limit"]).toBe("3");
    expect(res.headers["x-ratelimit-remaining"]).toBe(remaining);
  }

  const res = await callApi(fullKey, READ);

  expect(res.status).toBe(429);
  expect(res.body.error.code).toBe("RATE_LIMITED");
  const retryAfter = Number(res.headers["retry-after"]);
  expect(retryAfter).toBeGreaterThan(0);
  expect(retryAfter).toBeLessThanOrEqual(60);
  expect(res.body.error.retryAfter).toBe(retryAfter);
});

test("100 simultaneous requests never exceed the limit (date fixed)", async () => {
  useFakeDate();
  const { fullKey } = await keyWithLimit(10);

  const results = await Promise.all(Array.from({ length: 100 }, () => callApi(fullKey, READ)));
  const statuses = results.map((res) => res.status);

  expect(statuses.filter((status) => status === 200)).toHaveLength(10);
  expect(statuses.filter((status) => status === 429)).toHaveLength(90);
});

test("requests are allowed again once the 60-second window has passed", async () => {
  useFakeDate();
  const { fullKey } = await keyWithLimit(2);
  await callApi(fullKey, READ);
  await callApi(fullKey, READ);
  expect((await callApi(fullKey, READ)).status).toBe(429);

  moveTime(30 * SECOND);
  expect((await callApi(fullKey, READ)).status).toBe(429);

  moveTime(31 * SECOND);
  expect((await callApi(fullKey, READ)).status).toBe(200);
});

test("requests blocked for a wrong scope don't use up the limit", async () => {
  const { key, fullKey } = await keyWithLimit(2, ["read"]);

  for (let i = 0; i < 3; i++) {
    expect((await postApi(fullKey, "/v1/write/reports", { location: "Pune", temperature: 24 })).status).toBe(403);
  }
  expect(await redis.zCard(`rate:${key.id}`)).toBe(0);

  expect((await callApi(fullKey, READ)).status).toBe(200);
  expect((await callApi(fullKey, READ)).status).toBe(200);
  expect((await callApi(fullKey, READ)).status).toBe(429);
});

test("requests with an unknown key don't touch any key's limit", async () => {
  const { key, fullKey } = await keyWithLimit(1);

  expect((await callApi(`${fullKey}x`, READ)).status).toBe(401);

  expect(await redis.zCard(`rate:${key.id}`)).toBe(0);
  expect((await callApi(fullKey, READ)).status).toBe(200);
});

test("the old and new key after a rotation share one limit", async () => {
  const { agent, key, fullKey: oldKey } = await keyWithLimit(2);
  expect((await callApi(oldKey, READ)).status).toBe(200);

  const newKey = (await agent.post(`/api/keys/${key.id}/rotate`).set("Origin", ORIGIN)).body.fullKey;
  expect((await callApi(newKey, READ)).status).toBe(200);

  expect((await callApi(oldKey, READ)).status).toBe(429);
  expect((await callApi(newKey, READ)).status).toBe(429);
});
