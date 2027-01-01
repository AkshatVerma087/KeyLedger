import { afterEach, expect, test, vi } from "vitest";
import { listLogs } from "../src/features/logs/logsApi.js";
import { isBlocked, resultText } from "../src/features/logs/logText.js";
import { rangeText, usageOfKey } from "../src/features/usage/usageText.js";
import { formatDayAndTimeUtc, formatDayUtc } from "../src/lib/dates.js";

afterEach(() => vi.unstubAllGlobals());

const NOW = new Date("2027-01-01T12:00:00Z");

test.each([
  [200, "Accepted", false],
  [201, "Accepted", false],
  [400, "Accepted", false],
  [401, "Blocked: key not valid", true],
  [403, "Blocked: not allowed", true],
  [429, "Blocked: over limit", true],
  [502, "Accepted", false],
])("the result of a %i", (status, text, blocked) => {
  expect(resultText(status)).toBe(text);
  expect(isBlocked(status)).toBe(blocked);
});

// These hold in every time zone: the day and the year are those of UTC.
test("dates in UTC", () => {
  const format = (date) => formatDayAndTimeUtc(new Date(date), NOW);
  expect(format("2027-01-01T00:05:00Z")).toBe("1 Jan, 00:05");
  expect(format("2027-01-01T23:55:00Z")).toBe("1 Jan, 23:55");
  expect(format("2026-12-31T23:55:00Z")).toBe("31 Dec 2026, 23:55");
  expect(formatDayUtc(new Date("2027-01-01"), NOW)).toBe("1 Jan");
});

test("the range of the usage numbers", () => {
  const byDay = (...dates) => dates.map((date) => ({ date }));
  expect(rangeText(byDay("2027-01-04", "2027-01-05", "2027-01-10"), NOW)).toBe(
    "4 Jan to 10 Jan, UTC",
  );
  expect(rangeText(byDay("2026-12-26", "2027-01-01"), NOW)).toBe(
    "26 Dec 2026 to 1 Jan, UTC",
  );
});

test("a key that is not in the usage has no requests", () => {
  const entry = { keyId: "a", name: "Shop", total: 3, blocked: 1 };
  const usage = { byKey: [entry] };
  expect(usageOfKey(usage, "a")).toBe(entry);
  expect(usageOfKey(usage, "b")).toEqual({ total: 0, blocked: 0 });
});

test("listLogs sends only the filters there are", async () => {
  const fetch = vi.fn(async () => Response.json({ logs: [] }));
  vi.stubGlobal("fetch", fetch);
  await listLogs({ keyId: "a1", result: undefined, page: 2 }, {});
  expect(fetch.mock.calls[0][0]).toBe("/api/logs?keyId=a1&page=2");
});
