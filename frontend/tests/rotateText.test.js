import { describe, expect, test } from "vitest";
import {
  explainRotateError,
  newKeyText,
  oldKeyWarning,
  rotateQuestion,
} from "../src/features/keys/rotateText.js";
import {
  ApiError,
  RESULT_UNKNOWN,
  SERVER_UNREACHABLE,
} from "../src/lib/api.js";

// Without a Z these are local times, so the tests pass in every time zone.
const NOW = new Date("2027-01-01T12:00:00");
const at = (localTime) => new Date(localTime).toISOString();
const TOMORROW = at("2027-01-02T12:00:00");
const KEY = { name: "Shop", prefix: "al_live_new1", status: "active" };

test("how long the old key works", () => {
  expect(rotateQuestion(KEY, NOW)).toMatch(/for 24 hours/);
  expect(newKeyText(KEY, NOW)).toMatch(/for 24 more hours/);

  const later = { ...KEY, expiresAt: at("2027-01-03T12:00:00") };
  expect(rotateQuestion(later, NOW)).toMatch(/for 24 hours/);
  expect(newKeyText(later, NOW)).toMatch(/for 24 more hours/);

  const soon = { ...KEY, expiresAt: at("2027-01-01T18:00:00") };
  expect(rotateQuestion(soon, NOW)).toMatch(/until the key expires/);
  expect(newKeyText(soon, NOW)).toMatch(/until the key expires/);
});

describe("the warning about an older key", () => {
  const warning = (changes) => oldKeyWarning({ ...KEY, ...changes }, NOW);

  test("only while it works", () => {
    expect(warning()).toBeNull();
    expect(warning({ previousKeyExpiresAt: null })).toBeNull();
    expect(warning({ previousKeyExpiresAt: NOW.toISOString() })).toBeNull();
    expect(warning({ previousKeyExpiresAt: TOMORROW })).toBe(
      "An older key still works until 2 Jan, 12:00. Making a new one stops it at once.",
    );
  });

  test("the end date of the key counts for the old key too", () => {
    const expiresAt = at("2027-01-01T18:00:00");
    expect(warning({ previousKeyExpiresAt: TOMORROW, expiresAt })).toMatch(
      /until 1 Jan, 18:00/,
    );
  });
});

describe("explainRotateError", () => {
  const explain = (code, { key, ...state } = {}) =>
    explainRotateError(new ApiError({ code, requestId: "9f1c" }), {
      key: { ...KEY, ...key },
      sentPrefix: KEY.prefix,
      listFailed: false,
      now: NOW,
      ...state,
    });

  describe("no answer", () => {
    test("the key was replaced: do not rotate again", () => {
      const problem = explain(RESULT_UNKNOWN, {
        sentPrefix: "al_live_old1",
        key: { previousKeyExpiresAt: TOMORROW },
      });
      expect(problem.title).toBe("The new key is lost");
      expect(problem.text).toMatch(/can use the old key until 2 Jan, 12:00/);
      expect(problem.canRetry).toBe(false);
    });

    test("the key was replaced and the old one has ended", () => {
      const problem = explain(RESULT_UNKNOWN, { sentPrefix: "al_live_old1" });
      expect(problem.text).toMatch(/old key no longer works/);
      expect(problem.canRetry).toBe(true);
    });

    test("the key has not changed", () => {
      const problem = explain(RESULT_UNKNOWN);
      expect(problem.text).toMatch(/has not changed/);
      expect(problem.canRetry).toBe(true);
    });

    test("the list did not load either", () => {
      const problem = explain(RESULT_UNKNOWN, { listFailed: true });
      expect(problem.text).toMatch(/Don’t try again yet/);
      expect(problem.canRetry).toBe(false);
    });
  });

  test.each([
    ["KEY_CHANGED", /changed somewhere else/, true],
    ["KEY_NOT_ACTIVE", /revoked or has expired/, false],
    ["NOT_FOUND", /couldn’t find this key/, false],
    [SERVER_UNREACHABLE, /can’t reach the server/, true],
    ["INTERNAL_SERVER_ERROR", /include this number: 9f1c/, true],
  ])("%s", (code, text, canRetry) => {
    const problem = explain(code);
    expect(problem.text).toMatch(text);
    expect(problem.canRetry).toBe(canRetry);
  });
});
