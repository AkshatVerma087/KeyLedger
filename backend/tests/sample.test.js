import { jest } from "@jest/globals";
import {
  MINUTE, SECOND,
  callApi, createKey, mockOpenMeteo, moveTime, postApi, resetData, signupAgent, startApp, stopApp, useFakeDate,
} from "./helpers.js";

beforeAll(startApp);
afterAll(stopApp);
beforeEach(resetData);
afterEach(() => jest.restoreAllMocks());

async function readWriteKey() {
  const { agent } = await signupAgent();
  return (await createKey(agent)).fullKey;
}

// The weather cache lives for the whole file, so each test uses its own coordinates.
const weather = (key, lat, lon) => callApi(key, `/v1/read/weather?lat=${lat}&lon=${lon}`);

describe("weather (Open-Meteo mocked)", () => {
  test("returns lat, lon, temperature and wind speed from Open-Meteo", async () => {
    const fetchMock = mockOpenMeteo({ temperature: 21.5, windSpeed: 3.2 });
    const key = await readWriteKey();

    const res = await weather(key, 18.52, 73.86);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ lat: 18.52, lon: 73.86, temperature: 21.5, windSpeed: 3.2 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain("latitude=18.52&longitude=73.86");
  });

  test("uses the cache for 10 minutes, then fetches again", async () => {
    useFakeDate();
    const fetchMock = mockOpenMeteo();
    const key = await readWriteKey();

    await weather(key, 10.11, 20.22);
    await weather(key, 10.11, 20.22);
    await weather(key, 10.111, 20.222); // rounds to the same place
    expect(fetchMock).toHaveBeenCalledTimes(1);

    moveTime(9 * MINUTE);
    await weather(key, 10.11, 20.22);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    moveTime(MINUTE + SECOND);
    await weather(key, 10.11, 20.22);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test.each([
    ["no lat", "/v1/read/weather?lon=10"],
    ["an empty lat", "/v1/read/weather?lat=&lon=10"],
    ["a lat over 90", "/v1/read/weather?lat=91&lon=10"],
    ["a lon under -180", "/v1/read/weather?lat=10&lon=-181"],
    ["a lat that isn't a number", "/v1/read/weather?lat=abc&lon=10"],
    ["an unknown query field", "/v1/read/weather?lat=10&lon=10&units=f"],
  ])("rejects %s with 400 and doesn't call Open-Meteo", async (_, path) => {
    const fetchMock = mockOpenMeteo();
    const key = await readWriteKey();

    const res = await callApi(key, path);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_FAILED");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("an Open-Meteo error gives 502 WEATHER_UNAVAILABLE", async () => {
    jest.spyOn(globalThis, "fetch").mockResolvedValue(new Response("down", { status: 500 }));
    const key = await readWriteKey();

    const res = await weather(key, 30.3, 40.4);

    expect(res.status).toBe(502);
    expect(res.body.error.code).toBe("WEATHER_UNAVAILABLE");
  });

  test("a failed or timed-out request gives 502 WEATHER_UNAVAILABLE", async () => {
    jest.spyOn(globalThis, "fetch").mockRejectedValue(new DOMException("The operation timed out.", "TimeoutError"));
    const key = await readWriteKey();

    const res = await weather(key, 31.3, 41.4);

    expect(res.status).toBe(502);
    expect(res.body.error.code).toBe("WEATHER_UNAVAILABLE");
  });
});

describe("reports", () => {
  test("a write key saves a report and gets it back", async () => {
    const key = await readWriteKey();

    const res = await postApi(key, "/v1/write/reports", { location: "Pune", temperature: 24.5, note: "Sunny" });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: expect.any(String),
      location: "Pune",
      temperature: 24.5,
      note: "Sunny",
      createdAt: expect.any(String),
    });
  });

  test("the note is optional", async () => {
    const key = await readWriteKey();

    const res = await postApi(key, "/v1/write/reports", { location: "Pune", temperature: 24 });

    expect(res.status).toBe(201);
  });

  test("a read-only key can't save a report", async () => {
    const { agent } = await signupAgent();
    const { fullKey } = await createKey(agent, { scopes: ["read"] });

    const res = await postApi(fullKey, "/v1/write/reports", { location: "Pune", temperature: 24 });

    expect(res.status).toBe(403);
  });

  test.each([
    ["no location", { temperature: 24 }],
    ["an empty location", { location: "   ", temperature: 24 }],
    ["a location over 100 characters", { location: "a".repeat(101), temperature: 24 }],
    ["a temperature that is a string", { location: "Pune", temperature: "24" }],
    ["a note over 500 characters", { location: "Pune", temperature: 24, note: "a".repeat(501) }],
    ["an unknown field", { location: "Pune", temperature: 24, userId: "someone-else" }],
  ])("rejects %s with 400", async (_, body) => {
    const key = await readWriteKey();

    const res = await postApi(key, "/v1/write/reports", body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_FAILED");
  });

  test("reading returns the latest 20 reports, newest first", async () => {
    const key = await readWriteKey();
    for (let i = 1; i <= 25; i++) {
      await postApi(key, "/v1/write/reports", { location: "Pune", temperature: i, note: `report ${i}` });
      // The report model's createdAt default uses the real Date.now, which
      // fake time can't move, so wait a few real ms to keep the times apart.
      await new Promise((resolve) => setTimeout(resolve, 3));
    }

    const res = await callApi(key, "/v1/read/reports");

    expect(res.status).toBe(200);
    expect(res.body.reports).toHaveLength(20);
    expect(res.body.reports.map((r) => r.temperature)).toEqual(Array.from({ length: 20 }, (_, i) => 25 - i));
  });

  test("an owner sees only their own reports", async () => {
    const mine = await readWriteKey();
    const theirs = await readWriteKey();
    await postApi(mine, "/v1/write/reports", { location: "Pune", temperature: 24 });

    const res = await callApi(theirs, "/v1/read/reports");

    expect(res.status).toBe(200);
    expect(res.body.reports).toEqual([]);
  });
});
