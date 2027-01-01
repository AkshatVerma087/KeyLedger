// Dates in the reader's own time zone. The year shows only when it is not the
// current one.

const format = (date, now, options) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
    ...options,
  }).format(date);

// "10 Jan" or "10 Jan 2028"
export const formatDay = (date, now) => format(date, now);

// "31 Dec, 19:52" or "31 Dec 2026, 19:52"
export const formatDayAndTime = (date, now) =>
  format(date, now, { hour: "2-digit", minute: "2-digit" });
