import { RESULT_UNKNOWN, SERVER_UNREACHABLE } from "../../lib/api.js";
import { formatDayAndTime } from "../../lib/dates.js";
import { CANNOT_REACH_SERVER, somethingWentWrong } from "../../lib/errorText.js";
import { hasOldKey } from "./keyText.js";

/* The texts for rotating a key that works */

// The old key works for this long after a rotation, but never longer than the
// key itself: the end date counts for both.
const DAY_MS = 24 * 60 * 60 * 1000;

const expiresWithinADay = ({ expiresAt }, now) =>
  Boolean(expiresAt) && new Date(expiresAt) - now < DAY_MS;

// "2 Jan, 19:55"
function oldKeyEnd({ previousKeyExpiresAt, expiresAt }, now) {
  const ends = [previousKeyExpiresAt, expiresAt]
    .filter(Boolean)
    .map((end) => new Date(end));
  return formatDayAndTime(new Date(Math.min(...ends)), now);
}

export const rotateQuestion = (key, now) =>
  expiresWithinADay(key, now)
    ? `${key.name} gets a new key. The old one keeps working until the key expires.`
    : `${key.name} gets a new key. The old one keeps working for 24 hours, so there’s time to switch.`;

// Only one old key can work at a time. null when there is none.
export const oldKeyWarning = (key, now) =>
  hasOldKey(key, now)
    ? `An older key still works until ${oldKeyEnd(key, now)}. Making a new one stops it at once.`
    : null;

export const newKeyText = (key, now) =>
  "Copy it now. You won’t see it again. " +
  (expiresWithinADay(key, now)
    ? "The old key works until the key expires."
    : "The old key works for 24 more hours.");

export const CANNOT_ROTATE =
  "This key was revoked or has expired, so it can’t be replaced.";

/*
  What went wrong, as { title, text, canRetry }. There is a title only when the
  question of the dialog no longer fits.

  key:        as it is in the list now
  sentPrefix: the start of the key when the request was sent
  listFailed: the list could not be loaded again

  A lost answer needs care. If the key was replaced, the app still uses the old
  key, and a second rotation would stop that one.
*/
export function explainRotateError(
  error,
  { key, sentPrefix, listFailed, now },
) {
  switch (error.code) {
    case RESULT_UNKNOWN:
      if (key.prefix !== sentPrefix) return lostKey(key, now);
      if (listFailed)
        return {
          title: "We don’t know if this worked",
          text: "The key may have been replaced. Don’t try again yet: that could stop the key your app uses. Reload this page first.",
          canRetry: false,
        };
      return {
        text: "We got no answer, and the key has not changed. Wait a moment, then try again.",
        canRetry: true,
      };
    case "KEY_CHANGED":
      return {
        text: "This key was changed somewhere else just now. Nothing was replaced here. Try again if you still need a new key.",
        canRetry: true,
      };
    case "KEY_NOT_ACTIVE":
      return { text: CANNOT_ROTATE, canRetry: false };
    case "NOT_FOUND":
      return { text: "We couldn’t find this key.", canRetry: false };
    case SERVER_UNREACHABLE:
      return { text: CANNOT_REACH_SERVER, canRetry: true };
  }
  return { text: somethingWentWrong(error.requestId), canRetry: true };
}

function lostKey(key, now) {
  const title = "The new key is lost";
  const start = "The key was replaced, but we couldn’t show you the new one.";
  if (!hasOldKey(key, now))
    return {
      title,
      text: `${start} The old key no longer works, so make another new key.`,
      canRetry: true,
    };
  return {
    title,
    text: `${start} Your app can use the old key until ${oldKeyEnd(key, now)}. Before then, create a separate key for the app on the API Keys page. Rotating this one again stops the old key at once.`,
    canRetry: false,
  };
}
