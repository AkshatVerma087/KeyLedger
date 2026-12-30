import request from "supertest";
import {
  DAY, MINUTE, ORIGIN, PASSWORD, SECOND,
  app, cookieFrom, moveTime, resetData, signupAgent, startApp, stopApp, uniqueName, useFakeDate,
} from "./helpers.js";

beforeAll(startApp);
afterAll(stopApp);
beforeEach(resetData);

const signup = (body) => request(app).post("/api/auth/signup").set("Origin", ORIGIN).send(body);
const login = (body) => request(app).post("/api/auth/login").set("Origin", ORIGIN).send(body);

// The expiry tests send cookies by hand: the Supertest agent drops cookies it
// thinks have expired, which would test "no cookie" instead of "expired".
const me = (accessToken) => request(app).get("/api/auth/me").set("Cookie", `access_token=${accessToken}`);
const refreshWith = (refreshToken) =>
  request(app).post("/api/auth/refresh").set("Origin", ORIGIN).set("Cookie", `refresh_token=${refreshToken}`);

const tokensOf = (res) => ({
  access: cookieFrom(res, "access_token"),
  refresh: cookieFrom(res, "refresh_token"),
});

const setCookieLine = (res, name) => (res.headers["set-cookie"] ?? []).find((c) => c.startsWith(`${name}=`));

describe("signup", () => {
  test("creates the user, logs them in and returns only id and username", async () => {
    const username = uniqueName();
    const res = await signup({ username, password: PASSWORD });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ user: { id: expect.any(String), username } });

    const access = setCookieLine(res, "access_token");
    const refresh = setCookieLine(res, "refresh_token");
    expect(access).toMatch(/HttpOnly/);
    expect(access).toMatch(/SameSite=Strict/);
    expect(access).toMatch(/Path=\/api(;|$)/);
    expect(refresh).toMatch(/HttpOnly/);
    expect(refresh).toMatch(/SameSite=Strict/);
    expect(refresh).toMatch(/Path=\/api\/auth(;|$)/);
    expect(refresh).toMatch(/Expires=/);
  });

  test.each([
    ["a username under 3 characters", { username: "ab", password: PASSWORD }],
    ["a username over 30 characters", { username: "a".repeat(31), password: PASSWORD }],
    ["a password under 8 characters", { username: "valid_name", password: "short" }],
    ["a password over 72 bytes", { username: "valid_name", password: "é".repeat(37) }],
    ["a missing password", { username: "valid_name" }],
    ["a missing username", { password: PASSWORD }],
  ])("rejects %s with 400", async (_, body) => {
    const res = await signup(body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_FAILED");
  });

  test("a taken username gives 409 USERNAME_TAKEN", async () => {
    const username = uniqueName();
    await signup({ username, password: PASSWORD });

    const res = await signup({ username, password: PASSWORD });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("USERNAME_TAKEN");
  });

  test("two signups with the same username at the same moment give one 201 and one 409", async () => {
    const username = uniqueName();

    const results = await Promise.all([
      signup({ username, password: PASSWORD }),
      signup({ username, password: PASSWORD }),
    ]);

    expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
  });
});

describe("login", () => {
  test("returns the user and sets both cookies", async () => {
    const username = uniqueName();
    await signup({ username, password: PASSWORD });

    const res = await login({ username, password: PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: { id: expect.any(String), username } });
    expect(tokensOf(res).access).toBeTruthy();
    expect(tokensOf(res).refresh).toBeTruthy();
  });

  test("an unknown username and a wrong password get the same 401", async () => {
    const username = uniqueName();
    await signup({ username, password: PASSWORD });

    const unknown = await login({ username: "nobody_here", password: PASSWORD });
    const wrong = await login({ username, password: "wrong-password-99" });

    expect(unknown.status).toBe(401);
    expect(wrong.status).toBe(401);
    const { requestId: a, ...unknownError } = unknown.body.error;
    const { requestId: b, ...wrongError } = wrong.body.error;
    expect(unknownError).toEqual(wrongError);
    expect(unknownError.code).toBe("INVALID_CREDENTIALS");
  });
});

test("no response contains a password, a hash or a token", async () => {
  const username = uniqueName();
  const signupRes = await signup({ username, password: PASSWORD });
  const loginRes = await login({ username, password: PASSWORD });
  const meRes = await me(tokensOf(loginRes).access);

  for (const res of [signupRes, loginRes, meRes]) {
    const text = JSON.stringify(res.body);
    expect(text).not.toMatch(/password|hash|token/i);
    expect(text).not.toContain(PASSWORD);
    expect(text).not.toContain(tokensOf(signupRes).access);
    expect(text).not.toContain(tokensOf(signupRes).refresh);
  }
});

describe("/me", () => {
  test("returns the logged-in user", async () => {
    const { agent, username } = await signupAgent();

    const res = await agent.get("/api/auth/me");

    expect(res.status).toBe(200);
    expect(res.body.user.username).toBe(username);
  });

  test("gives 401 without a cookie", async () => {
    const res = await request(app).get("/api/auth/me");

    expect(res.status).toBe(401);
  });
});

describe("access token expiry", () => {
  test("is accepted at 9 min 59 s and refused at 10 min 1 s", async () => {
    useFakeDate();
    const { access } = tokensOf(await signup({ username: uniqueName(), password: PASSWORD }));

    moveTime(9 * MINUTE + 59 * SECOND);
    expect((await me(access)).status).toBe(200);

    moveTime(2 * SECOND);
    expect((await me(access)).status).toBe(401);
  });
});

describe("refresh", () => {
  test("rotates the refresh token, and the new cookies work", async () => {
    const first = tokensOf(await signup({ username: uniqueName(), password: PASSWORD }));

    const res = await refreshWith(first.refresh);
    const second = tokensOf(res);

    expect(res.status).toBe(204);
    expect(second.refresh).toBeTruthy();
    expect(second.refresh).not.toBe(first.refresh);
    expect((await me(second.access)).status).toBe(200);
  });

  test("without a cookie gives 401", async () => {
    const res = await request(app).post("/api/auth/refresh").set("Origin", ORIGIN);

    expect(res.status).toBe(401);
  });

  test("reusing an old token after 10 s ends the whole session", async () => {
    useFakeDate();
    const first = tokensOf(await signup({ username: uniqueName(), password: PASSWORD }));
    const second = tokensOf(await refreshWith(first.refresh));

    moveTime(11 * SECOND);
    const reuse = await refreshWith(first.refresh);

    expect(reuse.status).toBe(401);
    expect(setCookieLine(reuse, "access_token")).toMatch(/access_token=;/);
    expect((await refreshWith(second.refresh)).status).toBe(401);
    expect((await me(second.access)).status).toBe(401);
  });

  test("reusing an old token within 10 s gives 409, sets no cookie, and keeps the session", async () => {
    useFakeDate();
    const first = tokensOf(await signup({ username: uniqueName(), password: PASSWORD }));
    const second = tokensOf(await refreshWith(first.refresh));

    moveTime(2 * SECOND);
    const retry = await refreshWith(first.refresh);

    expect(retry.status).toBe(409);
    expect(retry.body.error.code).toBe("REFRESH_IN_PROGRESS");
    expect(retry.headers["set-cookie"]).toBeUndefined();
    expect((await me(second.access)).status).toBe(200);
    expect((await refreshWith(second.refresh)).status).toBe(204);
  });

  test("fails 7 days after login, even if it was refreshed", async () => {
    useFakeDate();
    const first = tokensOf(await signup({ username: uniqueName(), password: PASSWORD }));

    moveTime(6 * DAY);
    const refreshed = await refreshWith(first.refresh);
    expect(refreshed.status).toBe(204);

    moveTime(DAY + SECOND);
    expect((await refreshWith(tokensOf(refreshed).refresh)).status).toBe(401);
  });
});

describe("logout", () => {
  test("ends this session, and the old access token is refused at once", async () => {
    const { agent, res } = await signupAgent();
    const { access, refresh } = tokensOf(res);

    const out = await agent.post("/api/auth/logout").set("Origin", ORIGIN);

    expect(out.status).toBe(204);
    expect((await me(access)).status).toBe(401);
    expect((await refreshWith(refresh)).status).toBe(401);
  });

  test("without a session still gives 204", async () => {
    const res = await request(app).post("/api/auth/logout").set("Origin", ORIGIN);

    expect(res.status).toBe(204);
  });

  test("logout-all ends every session of the user", async () => {
    const { agent, res, username } = await signupAgent();
    const firstAccess = tokensOf(res).access;
    const secondAccess = tokensOf(await login({ username, password: PASSWORD })).access;

    const out = await agent.post("/api/auth/logout-all").set("Origin", ORIGIN);

    expect(out.status).toBe(204);
    expect((await me(firstAccess)).status).toBe(401);
    expect((await me(secondAccess)).status).toBe(401);
  });
});
