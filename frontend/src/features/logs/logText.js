/*
  The result of a request in words. Everything else counts as accepted, also a
  400 or a 502, so show the code next to it. A 401 can mean revoked, expired or
  ended; the log does not say which.
*/
const BLOCKED = {
  401: "Blocked: key not valid",
  403: "Blocked: not allowed",
  429: "Blocked: over limit",
};

export const isBlocked = (status) => status in BLOCKED;

export const resultText = (status) => BLOCKED[status] ?? "Accepted";
