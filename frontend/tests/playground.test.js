import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  buildRequest,
  explainReply,
  findMistake,
  FIRST_VALUES,
  LIST,
  SAVE,
  WEATHER,
} from "../src/features/playground/sampleRequest.js";
import { sendSample } from "../src/features/playground/sendSample.js";

const KEY = "al_live_not-a-real-key";
const mistakeIn = (kind, changes, key = KEY) =>
  findMistake(kind, key, { ...FIRST_VALUES, ...changes })?.field ?? null;

describe("the checks before sending", () => {
  test("the first values are fine", () => {
    for (const kind of [WEATHER, SAVE, LIST])
      expect(mistakeIn(kind, {})).toBe(null);
  });

  test("a key that is missing or can't be in a header", () => {
    expect(mistakeIn(LIST, {}, "  ")).toBe("apiKey");
    expect(mistakeIn(LIST, {}, "al_live_••••")).toBe("apiKey");
    expect(mistakeIn(LIST, {}, "al_live_a b")).toBe("apiKey");
    expect(mistakeIn(LIST, {}, ` ${KEY}\n`)).toBe(null);
  });

  test("latitude and longitude", () => {
    for (const lat of ["", " ", "abc", "90.1", "-91", "28,61", "Infinity"])
      expect(mistakeIn(WEATHER, { lat })).toBe("lat");
    for (const lat of ["90", "-90", "0", " 28.61 "])
      expect(mistakeIn(WEATHER, { lat })).toBe(null);
    expect(mistakeIn(WEATHER, { lon: "180.5" })).toBe("lon");
    expect(mistakeIn(WEATHER, { lon: "-180" })).toBe(null);
  });

  test("a report", () => {
    expect(mistakeIn(SAVE, { location: "  " })).toBe("location");
    expect(mistakeIn(SAVE, { temperature: "" })).toBe("temperature");
    expect(mistakeIn(SAVE, { temperature: "1e999" })).toBe("temperature");
    expect(mistakeIn(SAVE, { temperature: "-4.5", note: "" })).toBe(null);
  });

  test("fields of another request do not matter", () => {
    expect(mistakeIn(LIST, { lat: "", location: "" })).toBe(null);
    expect(mistakeIn(SAVE, { lat: "" })).toBe(null);
  });
});

describe("what is sent", () => {
  test("the place is in the address", () => {
    expect(buildRequest(WEATHER, FIRST_VALUES)).toEqual({
      method: "GET",
      path: "/v1/read/weather?lat=28.61&lon=77.21",
    });
  });

  test("the temperature is a number and an empty note is left out", () => {
    const values = { location: " Delhi ", temperature: "18.4", note: " " };
    expect(buildRequest(SAVE, values).body).toEqual({
      location: "Delhi",
      temperature: 18.4,
    });
    expect(buildRequest(SAVE, FIRST_VALUES).body.note).toBe("Clear sky");
  });
});

describe("sendSample", () => {
  let answer;
  const reply = (status, text, headers) =>
    new Response(text, { status, headers });

  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn(async () => answer()));
  });
  afterEach(() => vi.unstubAllGlobals());

  test("sends the key without the login cookies", async () => {
    answer = () => reply(201, "{}");
    await sendSample(KEY, { method: "POST", path: "/v1/x", body: { a: 1 } });
    const [path, options] = fetch.mock.calls[0];
    expect(path).toBe("/v1/x");
    expect(options).toMatchObject({
      method: "POST",
      credentials: "omit",
      body: '{"a":1}',
      headers: {
        Authorization: `Bearer ${KEY}`,
        "Content-Type": "application/json",
      },
    });
  });

  test("gives what is left", async () => {
    answer = () =>
      reply(200, '{"a":1}', {
        "X-RateLimit-Limit": "5",
        "X-RateLimit-Remaining": "0",
      });
    expect(await sendSample(KEY, { method: "GET", path: "/v1/x" })).toMatchObject(
      { status: 200, body: '{\n  "a": 1\n}', limit: 5, remaining: 0 },
    );
  });

  test("a refused key is an answer, without a limit", async () => {
    answer = () => reply(401, '{"error":{"code":"INVALID_API_KEY"}}');
    const got = await sendSample(KEY, { method: "GET", path: "/v1/x" });
    expect(got).toMatchObject({ status: 401, code: "INVALID_API_KEY" });
    expect(got.limit).toBe(undefined);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test("gives the seconds to wait", async () => {
    answer = () =>
      reply(429, '{"error":{"code":"RATE_LIMITED","retryAfter":42}}');
    expect(
      (await sendSample(KEY, { method: "GET", path: "/v1/x" })).retryAfter,
    ).toBe(42);
  });

  test("no answer from the backend is null", async () => {
    answer = () => Promise.reject(new TypeError("Failed to fetch"));
    expect(await sendSample(KEY, { method: "GET", path: "/v1/x" })).toBe(null);
    answer = () => reply(502, "<h1>Bad gateway</h1>");
    expect(await sendSample(KEY, { method: "GET", path: "/v1/x" })).toBe(null);
  });
});

test("only confusing replies get an explanation", () => {
  const explain = (status, code) => explainReply({ status, code });
  expect(explain(502, "WEATHER_UNAVAILABLE")).toMatch(/Your key is fine/);
  expect(explain(401)).toMatch(/doesn’t work/);
  expect(explain(403)).toMatch(/isn’t allowed/);
  expect(explain(200)).toBe(null);
  expect(explain(429)).toBe(null);
});
