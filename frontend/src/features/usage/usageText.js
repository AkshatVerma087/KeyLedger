import { formatDayUtc } from "../../lib/dates.js";

// The ranges the API accepts, as options for Tabs or Menu.
export const RANGES = [7, 14, 30].map((days) => ({
  value: days,
  label: `${days} days`,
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
