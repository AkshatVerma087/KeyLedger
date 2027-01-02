import { RESULT_UNKNOWN, SERVER_UNREACHABLE } from "../../lib/api.js";
import { formatDay, formatDayAndTime, formatFullDay } from "../../lib/dates.js";
import { CANNOT_REACH_SERVER, somethingWentWrong } from "../../lib/errorText.js";

/* What a key looks like in words */

// The backend still says "active" for an expired key, so look at the date too.
// It refuses a key from the moment of expiresAt itself.
export function keyState(key, now) {
  if (key.status === "revoked") return "revoked";
  if (key.expiresAt && new Date(key.expiresAt) <= now) return "expired";
  return "working";
}

// After a rotation the old key works for a while too.
export const hasOldKey = (key, now) =>
  Boolean(key.previousKeyExpiresAt) && new Date(key.previousKeyExpiresAt) > now;

export function statusText(key, now) {
  const state = keyState(key, now);
  if (state === "revoked") return "Revoked";
  if (state === "expired") return "Expired";
  return key.expiresAt
    ? `Expires ${formatDay(new Date(key.expiresAt), now)}`
    : "Active";
}

export function scopesText(scopes) {
  const canRead = scopes.includes("read");
  const canWrite = scopes.includes("write");
  if (canRead && canWrite) return "Read and save";
  return canRead ? "Read" : "Save";
}

export const lastUsedText = (key, now) =>
  key.lastUsedAt ? formatDayAndTime(new Date(key.lastUsedAt), now) : "Never";

export const NOT_USABLE = "This key can’t be used again.";

// The lines of the Settings tag on a key's own page.
export function settingsFacts(key, now) {
  const { limitPerMinute, expiresAt } = key;
  return [
    { label: "Can", value: `${scopesText(key.scopes)} data` },
    {
      label: "Limit",
      value: `${limitPerMinute} ${limitPerMinute === 1 ? "request" : "requests"} a minute`,
    },
    {
      label: keyState(key, now) === "expired" ? "Expired" : "Expires",
      value: expiresAt ? formatDayAndTime(new Date(expiresAt), now) : "Never",
    },
    { label: "Created", value: formatFullDay(new Date(key.createdAt), now) },
    { label: "Last used", value: lastUsedText(key, now) },
  ];
}

// "2 working, 1 expired, 1 revoked". Only working always shows.
export function countText(keys, now) {
  const count = { working: 0, expired: 0, revoked: 0 };
  for (const key of keys) count[keyState(key, now)] += 1;
  return Object.entries(count)
    .filter(([state, number]) => number > 0 || state === "working")
    .map(([state, number]) => `${number} ${state}`)
    .join(", ");
}

/* Keys that need attention */

// Two weeks: enough time to give an app another key.
const SOON_MS = 14 * 24 * 60 * 60 * 1000;

// The working keys that expire within two weeks, the first one to end first.
export const expiringSoon = (keys, now) =>
  keys
    .filter(
      (key) =>
        keyState(key, now) === "working" &&
        key.expiresAt &&
        new Date(key.expiresAt) - now <= SOON_MS,
    )
    .sort((a, b) => new Date(a.expiresAt) - new Date(b.expiresAt));

/* Finding a key in the list */

// An expired key is neither working nor revoked, so only "All keys" has it.
export const SHOW = [
  { value: "all", label: "All keys" },
  { value: "working", label: "Working" },
  { value: "revoked", label: "Revoked" },
];

// Phones type ’ and most keyboards ', so they count as the same.
const searchable = (text) => text.toLowerCase().replaceAll("’", "'");

export const matchesName = (name, search) =>
  searchable(name).includes(searchable(search.trim()));

// show: a value from SHOW. search: what was typed.
export const findKeys = (keys, { show, search }, now) =>
  keys.filter(
    (key) =>
      (show === "all" || keyState(key, now) === show) &&
      matchesName(key.name, search),
  );

export const nothingFoundTitle = (search) =>
  search.trim() ? `No key matches “${search.trim()}”` : "No keys here";

/* What is wrong with the form: { name, form }, with only the messages there
   are. "form" is for what does not belong to the name. */

// The rules are those of CreateKeyBody in docs/api.md.
export function checkNewKey({ name, scopes }) {
  const errors = {};
  if (!name) errors.name = "Enter the app’s name.";
  else if (name.length > 50) errors.name = "Use at most 50 characters.";
  if (scopes.length === 0)
    errors.form = "Let the key read data, save data or both.";
  return errors;
}

export function explainCreateError(error) {
  switch (error.code) {
    case RESULT_UNKNOWN:
      return {
        form: "We got no answer. The key may be in your list, but its full text is lost. Check the list before you try again.",
      };
    case SERVER_UNREACHABLE:
      return { form: CANNOT_REACH_SERVER };
    case "VALIDATION_FAILED": {
      const problem = error.errors.find(({ field }) => field === "name");
      if (problem) return { name: problem.error };
    }
  }
  return { form: somethingWentWrong(error.requestId) };
}

/* Revoking a key */

// What the dialog says before it happens.
export function revokeWarning(key, now) {
  if (keyState(key, now) === "expired")
    return `${key.name} has already expired. You can’t undo this.`;
  return hasOldKey(key, now)
    ? `${key.name} will stop working at once, and so will its old key. You can’t undo this.`
    : `${key.name} will stop working at once. You can’t undo this.`;
}

/* After a rotation */

// "2 Jan, 19:55". The end date of the key counts for the old key too.
export function oldKeyEnd({ previousKeyExpiresAt, expiresAt }, now) {
  const ends = [previousKeyExpiresAt, expiresAt]
    .filter(Boolean)
    .map((end) => new Date(end));
  return formatDayAndTime(new Date(Math.min(...ends)), now);
}

export const oldKeyNotice = (key, now) =>
  keyState(key, now) === "expired"
    ? "There is still an old key. It stopped working when this key expired."
    : `The old key still works until ${oldKeyEnd(key, now)}.`;

// For a change that does no harm when it is sent twice.
// doneWords: for example "the key was revoked"
export function explainChangeError(error, doneWords) {
  switch (error.code) {
    case RESULT_UNKNOWN:
      return `We got no answer, so we don’t know if ${doneWords}. It’s safe to try again.`;
    case SERVER_UNREACHABLE:
      return CANNOT_REACH_SERVER;
    case "NOT_FOUND":
      return "We couldn’t find this key.";
  }
  return somethingWentWrong(error.requestId);
}
