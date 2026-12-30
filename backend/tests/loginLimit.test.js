import request from "supertest";
import { ORIGIN, PASSWORD, app, redis, resetData, startApp, stopApp, uniqueName } from "./helpers.js";

const WRONG = "wrong-password-99";

beforeAll(startApp);
afterAll(stopApp);
beforeEach(resetData);

const signup = (username) =>
  request(app).post("/api/auth/signup").set("Origin", ORIGIN).send({ username, password: PASSWORD });
const login = (username, password = WRONG) =>
  request(app).post("/api/auth/login").set("Origin", ORIGIN).send({ username, password });

async function failTimes(username, times) {
  for (let i = 0; i < times; i++) {
    const res = await login(username);
    expect(res.status).toBe(401);
  }
}

// The lockout lives in Redis, and Jest fake time can't move Redis's clock.
// These read the counters directly, and expire them to stand in for 15 minutes.
const userKey = async () => (await redis.keys("login:*"))[0];
const ipKey = async () => (await redis.keys("attempts:*"))[0];

async function expireAllLimits() {
  const keys = [...(await redis.keys("login:*")), ...(await redis.keys("attempts:*"))];
  await Promise.all(keys.map((key) => redis.pExpire(key, 1)));
  await new Promise((resolve) => setTimeout(resolve, 50));
}

test("the 6th attempt for a username + IP gives 429 with Retry-After, even with the right password", async () => {
  const username = uniqueName();
  await signup(username);
  await failTimes(username, 5);

  const res = await login(username, PASSWORD);

  expect(res.status).toBe(429);
  expect(res.body.error.code).toBe("TOO_MANY_ATTEMPTS");
  const retryAfter = Number(res.headers["retry-after"]);
  expect(retryAfter).toBeGreaterThan(0);
  expect(retryAfter).toBeLessThanOrEqual(15 * 60);
  expect(res.body.error.retryAfter).toBe(retryAfter);
});

test("a successful login clears the count for that username + IP", async () => {
  const username = uniqueName();
  await signup(username);
  await failTimes(username, 4);

  expect((await login(username, PASSWORD)).status).toBe(200);

  await failTimes(username, 5);
});

test("the 31st login or signup attempt from one IP gives 429", async () => {
  await signup(uniqueName());
  for (let i = 0; i < 29; i++) {
    expect((await login(uniqueName("nobody"))).status).toBe(401);
  }

  const res = await signup(uniqueName());

  expect(res.status).toBe(429);
  expect(res.body.error.code).toBe("TOO_MANY_ATTEMPTS");
}, 60000);

test("10 bad logins at the same moment: exactly 5 are checked and 5 are blocked", async () => {
  const username = uniqueName();
  await signup(username);

  const results = await Promise.all(Array.from({ length: 10 }, () => login(username)));
  const statuses = results.map((res) => res.status);

  expect(statuses.filter((status) => status === 401)).toHaveLength(5);
  expect(statuses.filter((status) => status === 429)).toHaveLength(5);
});

test("retrying while locked out does not extend the lockout", async () => {
  const username = uniqueName();
  await signup(username);
  await failTimes(username, 5);
  const ttlBefore = await redis.ttl(await userKey());

  const retryAfters = [];
  for (let i = 0; i < 3; i++) {
    const res = await login(username);
    expect(res.status).toBe(429);
    retryAfters.push(res.body.error.retryAfter);
  }
  const ttlAfter = await redis.ttl(await userKey());

  expect(ttlBefore).toBeGreaterThan(0);
  expect(ttlAfter).toBeLessThanOrEqual(ttlBefore);
  expect(Math.max(...retryAfters)).toBeLessThanOrEqual(ttlBefore);
});

test("40 retries while locked out don't use up the IP limit, and login works once the window ends", async () => {
  const username = uniqueName();
  await signup(username);
  await failTimes(username, 5);
  const ipCountBefore = Number(await redis.get(await ipKey()));

  for (let i = 0; i < 40; i++) {
    const res = await login(username);
    expect(res.status).toBe(429);
  }

  expect(Number(await redis.get(await ipKey()))).toBe(ipCountBefore);

  await expireAllLimits();
  expect((await login(username, PASSWORD)).status).toBe(200);
});
