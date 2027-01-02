import { describe, expect, test } from "vitest";
import { expiringSoon } from "../src/features/keys/keyText.js";
import { chartSizes, hasDayName } from "../src/features/usage/usageChart.js";
import { percentText, periodText } from "../src/features/usage/usageText.js";

const day = (accepted, blocked = 0) => ({ accepted, blocked });
const values = (byDay) => chartSizes(byDay).lines.map(({ value }) => value);

describe("the sizes of the chart", () => {
  test("the grid lines are round numbers above the busiest day", () => {
    expect(values([day(429), day(120)])).toEqual([450, 300, 150, 0]);
    expect(values([day(1)])).toEqual([3, 2, 1, 0]);
    expect(values([day(4)])).toEqual([6, 4, 2, 0]);
    expect(values([day(45)])).toEqual([45, 30, 15, 0]);
    expect(values([day(2_900_000)])[0]).toBe(3_000_000);
  });

  test("days without requests still give a chart", () => {
    const { lines, columns } = chartSizes([day(0), day(0)]);
    expect(lines.map(({ y }) => Math.round(y))).toEqual([0, 67, 133, 200]);
    expect(columns).toEqual([
      { up: 0, down: 0 },
      { up: 0, down: 0 },
    ]);
  });

  test("one blocked request among thousands can be seen", () => {
    expect(chartSizes([day(9000, 1)]).columns[0].down).toBe(2);
  });

  test.each([
    [0, 50],
    [10, 400],
    [300, 300],
    [1, 99999],
  ])("%i accepted and %i blocked both fit", (accepted, blocked) => {
    const { up, down } = chartSizes([day(accepted, blocked)]).columns[0];
    expect(up).toBeLessThanOrEqual(200);
    expect(down).toBeLessThanOrEqual(42);
  });
});

test("the days with a name, always the last one", () => {
  const named = (count) =>
    Array.from({ length: count }, (_, index) => index).filter((index) =>
      hasDayName(index, count),
    );
  expect(named(7)).toHaveLength(7);
  expect(named(14)).toEqual([1, 3, 5, 7, 9, 11, 13]);
  expect(named(30)).toEqual([4, 9, 14, 19, 24, 29]);
});

test("the period says once what both days share", () => {
  const period = (first, last) => periodText([{ date: first }, { date: last }]);
  expect(period("2026-12-25", "2026-12-31")).toBe(
    "25 to 31 December 2026, days in UTC",
  );
  expect(period("2026-11-25", "2026-12-01")).toBe(
    "25 November to 1 December 2026, days in UTC",
  );
  expect(period("2026-12-26", "2027-01-01")).toBe(
    "26 December 2026 to 1 January 2027, days in UTC",
  );
});

test("the blocked percentage", () => {
  expect(percentText(0, 0)).toBe("0%");
  expect(percentText(254, 2720)).toBe("9.3%");
  expect(percentText(5, 5)).toBe("100.0%");
});

test("keys that expire within two weeks, the first to end first", () => {
  const NOW = new Date("2027-01-01T12:00:00Z");
  const key = (name, expiresAt, status = "active") => ({
    name,
    expiresAt,
    status,
  });
  const names = expiringSoon(
    [
      key("later", "2027-01-15T12:00:01Z"),
      key("second", "2027-01-15T12:00:00Z"),
      key("first", "2027-01-02T12:00:00Z"),
      key("expired", "2027-01-01T12:00:00Z"),
      key("revoked", "2027-01-02T12:00:00Z", "revoked"),
      key("no end"),
    ],
    NOW,
  ).map(({ name }) => name);
  expect(names).toEqual(["first", "second"]);
});
