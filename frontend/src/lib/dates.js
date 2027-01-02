// Dates in the reader's own time zone, or in UTC when the name says so. The year
// shows only when it is not the current one.

const format = (date, now, options) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
    ...options,
  }).format(date);

const formatUtc = (date, now, options) =>
  format(date, now, {
    year:
      date.getUTCFullYear() === now.getUTCFullYear() ? undefined : "numeric",
    timeZone: "UTC",
    ...options,
  });

const TIME = { hour: "2-digit", minute: "2-digit" };

// "10 Jan" or "10 Jan 2028"
export const formatDay = (date, now) => format(date, now);

// "1 December 2026", always with the year
export const formatFullDay = (date, now) =>
  format(date, now, { month: "long", year: "numeric" });

// "10 January" or "10 January 2028"
export const formatLongDay = (date, now) =>
  format(date, now, { month: "long" });

// "31 Dec, 19:52" or "31 Dec 2026, 19:52"
export const formatDayAndTime = (date, now) =>
  format(date, now, TIME);

// The logs and the usage numbers are in UTC.
export const formatDayUtc = (date, now) => formatUtc(date, now);
export const formatFullDayUtc = (date) =>
  formatUtc(date, date, { month: "long", year: "numeric" });
export const formatDayAndTimeUtc = (date, now) => formatUtc(date, now, TIME);
