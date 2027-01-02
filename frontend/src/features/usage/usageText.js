import { formatDayUtc, formatFullDayUtc } from "../../lib/dates.js";

// The ranges the API accepts, as options for Tabs or Menu.
export const RANGES = [7, 14, 30].map((days) => ({
  value: days,
  label: `${days} days`,
  chosenLabel: `Last ${days} days`,
}));

// byKey has only keys with requests, so a key that is not there has none.
export const usageOfKey = (usage, keyId) =>
  usage.byKey.find((entry) => entry.keyId === keyId) ?? { total: 0, blocked: 0 };

// "26 Dec to 1 Jan, UTC"
export function rangeText(byDay, now) {
  const [first, last] = [byDay[0], byDay.at(-1)].map(({ date }) =>
    formatDayUtc(new Date(date), now),
  );
  return `${first} to ${last}, UTC`;
}

// "25 to 31 December 2026, days in UTC". What both days share is said once.
export function periodText(byDay) {
  const first = formatFullDayUtc(new Date(byDay[0].date)).split(" ");
  const last = formatFullDayUtc(new Date(byDay.at(-1).date)).split(" ");
  while (first.length > 1 && first.at(-1) === last[first.length - 1])
    first.pop();
  return `${first.join(" ")} to ${last.join(" ")}, days in UTC`;
}

// "9.3%"
export const percentText = (part, whole) =>
  part === 0 ? "0%" : `${((part / whole) * 100).toFixed(1)}%`;
