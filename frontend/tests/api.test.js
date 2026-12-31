import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// A fresh copy for each test: the refresh state lives in the file itself.
let api, sendLogout, onSessionEnded;
let calls; // every request, as "GET /api/keys"
let answers; // what the fake backend answers, by "GET /api/keys"
let sessionEnded;

const reply = (status, body, headers) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers,
  });
const failure = (status, code, more) =>
  reply(status, { error: { code, message: code, requestId: "r1", ...more } });
const unauthorized = () => failure(401, "UNAUTHORIZED");

// Fails like a real fetch when it is aborted.
const never = (options) =>
  new Promise((_, reject) => {
    options.signal.addEventListener("abort", () =>
      reject(new DOMException("Aborted", "AbortError")),
    );
  });

// A promise that the test settles by hand.
function later() {
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

const count = (call) => calls.filter((made) => made === call).length;
const errorOf = (promise) =>
  promise.then(
    () => {
      throw new Error("It should have failed");
    },
    (error) => error,
  );
const flush = () => vi.advanceTimersByTimeAsync(0);

const REFRESH = "POST /api/auth/refresh";
const LOGOUT = "POST /api/auth/logout";
const KEYS = "GET /api/keys";

beforeEach(async () => {
  vi.useFakeTimers();
  vi.resetModules();
  ({ api, sendLogout, onSessionEnded } = await import("../src/lib/api.js"));
  calls = [];
  answers = {};
  sessionEnded = vi.fn();
  onSessionEnded(sessionEnded);
  vi.stubGlobal(
    "fetch",
    vi.fn(async (path, options) => {
      const call = `${options.method} ${path}`;
      calls.push(call);
      const answer = answers[call];
      // A list gives one answer per call, and then the last one again.
      const next = Array.isArray(answer)
        ? answer.length > 1
          ? answer.shift()
          : answer[0]
        : answer;
      return next(options);
    }),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("a call", () => {
  test("sends JSON and cookies, and returns the data", async () => {
    answers["POST /api/keys"] = () => reply(201, { key: { id: "1" } });
    const data = await api("/api/keys", {
      method: "POST",
      body: { name: "App" },
    });
    expect(data).toEqual({ key: { id: "1" } });
    const [, options] = fetch.mock.calls[0];
    expect(options).toMatchObject({
      method: "POST",
      body: '{"name":"App"}',
      credentials: "same-origin",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
    });
  });

  test("gives null for a 204", async () => {
    answers["DELETE /api/keys/1/previous"] = () => reply(204);
    const options = { method: "DELETE" };
    expect(await api("/api/keys/1/previous", options)).toBeNull();
  });

  test("refuses a /v1 path", async () => {
    await expect(api("/v1/read/weather")).rejects.toThrow("Not an /api path");
    expect(calls).toEqual([]);
  });

  test("puts every part of a backend error in ApiError", async () => {
    const errors = [{ field: "name", error: "Too long" }];
    answers["POST /api/keys"] = () =>
      failure(400, "VALIDATION_FAILED", { errors });
    const error = await errorOf(api("/api/keys", { method: "POST", body: {} }));
    expect(error).toMatchObject({
      name: "ApiError",
      status: 400,
      code: "VALIDATION_FAILED",
      message: "VALIDATION_FAILED",
      errors,
      requestId: "r1",
    });
  });

  test("keeps retryAfter", async () => {
    answers["POST /api/auth/login"] = () =>
      failure(429, "TOO_MANY_ATTEMPTS", { retryAfter: 120 });
    const error = await errorOf(
      api("/api/auth/login", { method: "POST", refresh: false }),
    );
    expect(error).toMatchObject({ status: 429, retryAfter: 120, errors: [] });
  });

  test("an answer that is not ours: unexpected", async () => {
    answers[KEYS] = () => new Response("<h1>Hm</h1>", { status: 404 });
    expect(await errorOf(api("/api/keys"))).toMatchObject({
      status: 404,
      code: "UNEXPECTED_RESPONSE",
    });
  });
});

describe("no answer from the backend", () => {
  const lost = () => Promise.reject(new TypeError("Failed to fetch"));
  const proxyError = () => new Response("", { status: 502 });

  test.each([
    ["the connection fails", lost],
    ["a proxy answers for it", proxyError],
    ["a page comes back instead of JSON", () => new Response("<html>")],
  ])("loading, when %s: SERVER_UNREACHABLE", async (_, answer) => {
    answers[KEYS] = answer;
    const error = await errorOf(api("/api/keys"));
    expect(error).toMatchObject({ code: "SERVER_UNREACHABLE" });
    expect(count(REFRESH)).toBe(0);
    expect(sessionEnded).not.toHaveBeenCalled();
  });

  test.each([
    ["the connection fails", lost],
    ["a proxy answers for it", proxyError],
  ])("a change, when %s: RESULT_UNKNOWN", async (_, answer) => {
    answers["POST /api/keys"] = answer;
    const error = await errorOf(api("/api/keys", { method: "POST" }));
    expect(error).toMatchObject({
      code: "RESULT_UNKNOWN",
      message: "We don’t know if this worked. Check before you try again.",
    });
    expect(count("POST /api/keys")).toBe(1);
  });

  test("an error 500 from our backend is a known result", async () => {
    answers["POST /api/keys"] = () => failure(500, "INTERNAL_SERVER_ERROR");
    const error = await errorOf(api("/api/keys", { method: "POST" }));
    expect(error).toMatchObject({ status: 500, code: "INTERNAL_SERVER_ERROR" });
  });

  test("loading stops after 20 seconds", async () => {
    answers[KEYS] = never;
    const settled = vi.fn();
    const result = errorOf(api("/api/keys")).then((error) => {
      settled();
      return error;
    });
    await vi.advanceTimersByTimeAsync(19_900);
    expect(settled).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(200);
    expect(await result).toMatchObject({ code: "SERVER_UNREACHABLE" });
  });

  test("a change gets 60 seconds, then the result is unknown", async () => {
    answers["POST /api/keys"] = never;
    const settled = vi.fn();
    const result = errorOf(api("/api/keys", { method: "POST" })).then(
      (error) => {
        settled();
        return error;
      },
    );
    await vi.advanceTimersByTimeAsync(59_900);
    expect(settled).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(200);
    expect(await result).toMatchObject({ code: "RESULT_UNKNOWN" });
  });

  test("a change that answers after 25 seconds works", async () => {
    answers["POST /api/keys"] = () =>
      new Promise((done) => {
        setTimeout(() => done(reply(201, { fullKey: "x" })), 25_000);
      });
    const result = api("/api/keys", { method: "POST" });
    await vi.advanceTimersByTimeAsync(25_000);
    expect(await result).toEqual({ fullKey: "x" });
  });

  test("the time limit also covers reading the answer", async () => {
    answers[KEYS] = (options) => ({
      status: 200,
      ok: true,
      headers: new Headers(),
      text: () => never(options),
    });
    const result = errorOf(api("/api/keys"));
    await vi.advanceTimersByTimeAsync(20_000);
    expect(await result).toMatchObject({ code: "SERVER_UNREACHABLE" });
  });

  test("a call the page cancels is not an ApiError", async () => {
    answers[KEYS] = never;
    const controller = new AbortController();
    const result = errorOf(api("/api/keys", { signal: controller.signal }));
    await flush();
    controller.abort();
    expect((await result).name).toBe("AbortError");
  });
});

describe("session refresh", () => {
  const ok = () => reply(200, { keys: [] });

  test("refreshes once and tries the request once more", async () => {
    answers = { [KEYS]: [unauthorized, ok], [REFRESH]: () => reply(204) };
    expect(await api("/api/keys")).toEqual({ keys: [] });
    expect(calls).toEqual([KEYS, REFRESH, KEYS]);
  });

  test("sends the body again when it retries a change", async () => {
    answers = {
      "POST /api/keys": [unauthorized, () => reply(201, {})],
      [REFRESH]: () => reply(204),
    };
    await api("/api/keys", { method: "POST", body: { name: "App" } });
    expect(fetch.mock.calls[2][1].body).toBe('{"name":"App"}');
  });

  test("requests that fail together share one refresh", async () => {
    const refresh = later();
    answers = {
      [KEYS]: [unauthorized, ok],
      "GET /api/usage": [unauthorized, ok],
      "GET /api/logs": [unauthorized, ok],
      [REFRESH]: () => refresh.promise,
    };
    const all = Promise.all(["keys", "usage", "logs"].map((p) => api(`/api/${p}`)));
    await flush();
    expect(count(REFRESH)).toBe(1);
    refresh.resolve(reply(204));
    await all;
    expect(count(REFRESH)).toBe(1);
    expect(calls).toHaveLength(7);
  });

  test("a request that fails after the refresh only tries again", async () => {
    const late = later();
    answers = {
      [KEYS]: [unauthorized, ok],
      "GET /api/usage": [() => late.promise, ok],
      [REFRESH]: () => reply(204),
    };
    const slow = api("/api/usage");
    await api("/api/keys");
    late.resolve(unauthorized());
    expect(await slow).toEqual({ keys: [] });
    expect(count(REFRESH)).toBe(1);
  });

  test("a later expiry refreshes again", async () => {
    answers = {
      [KEYS]: [unauthorized, ok, unauthorized, ok],
      [REFRESH]: () => reply(204),
    };
    await api("/api/keys");
    await api("/api/keys");
    expect(count(REFRESH)).toBe(2);
  });

  test("409: waits a moment for the other tab, then tries again", async () => {
    answers = {
      [KEYS]: [unauthorized, ok],
      [REFRESH]: () => failure(409, "REFRESH_IN_PROGRESS"),
    };
    const result = api("/api/keys");
    await vi.advanceTimersByTimeAsync(290);
    expect(count(KEYS)).toBe(1);
    await vi.advanceTimersByTimeAsync(20);
    expect(await result).toEqual({ keys: [] });
    expect(sessionEnded).not.toHaveBeenCalled();
  });

  test("refresh gets a 401: the session is over, told once", async () => {
    answers = {
      [KEYS]: unauthorized,
      "GET /api/usage": unauthorized,
      [REFRESH]: unauthorized,
    };
    const errors = await Promise.all([
      errorOf(api("/api/keys")),
      errorOf(api("/api/usage")),
    ]);
    expect(errors.map((e) => e.code)).toEqual(["UNAUTHORIZED", "UNAUTHORIZED"]);
    expect(calls).toHaveLength(3);
    expect(sessionEnded).toHaveBeenCalledTimes(1);
  });

  test("no new refresh for a request that fails after that", async () => {
    const late = later();
    answers = {
      [KEYS]: unauthorized,
      "GET /api/usage": () => late.promise,
      [REFRESH]: unauthorized,
    };
    const slow = errorOf(api("/api/usage"));
    await errorOf(api("/api/keys"));
    late.resolve(unauthorized());
    expect((await slow).code).toBe("UNAUTHORIZED");
    expect(count(REFRESH)).toBe(1);
  });

  test("refresh can't reach the server: still logged in", async () => {
    answers = {
      [KEYS]: unauthorized,
      [REFRESH]: () => Promise.reject(new TypeError("Failed to fetch")),
    };
    const error = await errorOf(api("/api/keys"));
    expect(error.code).toBe("SERVER_UNREACHABLE");
    expect(calls).toEqual([KEYS, REFRESH]);
    expect(sessionEnded).not.toHaveBeenCalled();
  });

  test("a change whose refresh is lost was never made", async () => {
    answers = {
      "POST /api/keys": unauthorized,
      [REFRESH]: () => new Response("", { status: 502 }),
    };
    const error = await errorOf(api("/api/keys", { method: "POST" }));
    expect(error.code).toBe("SERVER_UNREACHABLE");
  });

  test("the refresh gets 60 seconds", async () => {
    answers = { [KEYS]: unauthorized, [REFRESH]: never };
    const settled = vi.fn();
    const result = errorOf(api("/api/keys")).then((error) => {
      settled();
      return error;
    });
    await vi.advanceTimersByTimeAsync(59_900);
    expect(settled).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(200);
    expect(await result).toMatchObject({ code: "SERVER_UNREACHABLE" });
  });

  test("still 401 after the refresh: no loop, the session is over", async () => {
    answers = { [KEYS]: unauthorized, [REFRESH]: () => reply(204) };
    expect((await errorOf(api("/api/keys"))).code).toBe("UNAUTHORIZED");
    expect(calls).toEqual([KEYS, REFRESH, KEYS]);
    expect(sessionEnded).toHaveBeenCalledTimes(1);
  });

  test.each([
    ["a wrong password", "INVALID_CREDENTIALS", { refresh: true }],
    ["any 401 on login", "UNAUTHORIZED", { refresh: false }],
  ])("no refresh after %s", async (_, code, options) => {
    answers["POST /api/auth/login"] = () => failure(401, code);
    const error = await errorOf(
      api("/api/auth/login", { method: "POST", ...options }),
    );
    expect(error.code).toBe(code);
    expect(calls).toHaveLength(1);
  });
});

describe("logout", () => {
  test("waits for a running refresh", async () => {
    const refresh = later();
    answers = {
      [KEYS]: [unauthorized, () => reply(200, {})],
      [REFRESH]: () => refresh.promise,
      [LOGOUT]: () => reply(204),
    };
    const load = api("/api/keys");
    await flush();
    const logout = sendLogout();
    await vi.advanceTimersByTimeAsync(5000);
    expect(count(LOGOUT)).toBe(0);
    refresh.resolve(reply(204));
    await Promise.all([load.catch(() => {}), logout]);
    expect(calls.indexOf(LOGOUT)).toBeGreaterThan(calls.indexOf(REFRESH));
  });

  test("is still sent when that refresh fails", async () => {
    const refresh = later();
    answers = {
      [KEYS]: unauthorized,
      [REFRESH]: () => refresh.promise,
      [LOGOUT]: () => reply(204),
    };
    const load = errorOf(api("/api/keys"));
    await flush();
    const logout = sendLogout();
    refresh.resolve(failure(500, "INTERNAL_SERVER_ERROR"));
    await logout;
    await load;
    expect(count(LOGOUT)).toBe(1);
  });

  test("no refresh starts while it runs, or after it worked", async () => {
    const logoutReply = later();
    answers = {
      [KEYS]: unauthorized,
      [REFRESH]: () => reply(204),
      [LOGOUT]: () => logoutReply.promise,
    };
    const logout = sendLogout();
    const load = errorOf(api("/api/keys"));
    await vi.advanceTimersByTimeAsync(1000);
    expect(count(REFRESH)).toBe(0);
    logoutReply.resolve(reply(204));
    await logout;
    expect((await load).code).toBe("UNAUTHORIZED");
    expect(count(REFRESH)).toBe(0);
  });

  test("if it fails, the waiting request refreshes after all", async () => {
    const logoutReply = later();
    answers = {
      [KEYS]: [unauthorized, () => reply(200, { keys: [] })],
      [REFRESH]: () => reply(204),
      [LOGOUT]: () => logoutReply.promise,
    };
    const logout = errorOf(sendLogout());
    const load = api("/api/keys");
    await flush();
    logoutReply.resolve(new Response("", { status: 502 }));
    expect((await logout).code).toBe("RESULT_UNKNOWN");
    expect(await load).toEqual({ keys: [] });
    expect(count(REFRESH)).toBe(1);
  });
});
