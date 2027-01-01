import { describe, expect, test } from "vitest";
import {
  checkNewKey,
  countText,
  explainChangeError,
  explainCreateError,
  findKeys,
  keyState,
  lastUsedText,
  nothingFoundTitle,
  oldKeyNotice,
  revokeWarning,
  scopesText,
  settingsFacts,
  statusText,
} from "../src/features/keys/keyText.js";
import {
  ApiError,
  RESULT_UNKNOWN,
  SERVER_UNREACHABLE,
} from "../src/lib/api.js";

// Without a Z these are local times, so the tests pass in every time zone.
const NOW = new Date("2027-01-01T12:00:00");
const at = (localTime) => new Date(localTime).toISOString();
const active = (expiresAt) => ({ status: "active", expiresAt });

describe("the state of a key", () => {
  test.each([
    ["no end date", active(), "working", "Active"],
    [
      "an end date",
      active(at("2027-01-10T12:00:00")),
      "working",
      "Expires 10 Jan",
    ],
    [
      "an end date in another year",
      active(at("2028-06-01T12:00:00")),
      "working",
      "Expires 1 Jun 2028",
    ],
    [
      "one second left",
      active(at("2027-01-01T12:00:01")),
      "working",
      "Expires 1 Jan",
    ],
    ["the moment it ends", active(NOW.toISOString()), "expired", "Expired"],
    [
      "an end date in the past",
      active(at("2026-12-31T12:00:00")),
      "expired",
      "Expired",
    ],
    ["revoked", { status: "revoked" }, "revoked", "Revoked"],
    [
      "revoked and past its end date",
      { status: "revoked", expiresAt: at("2026-12-31T12:00:00") },
      "revoked",
      "Revoked",
    ],
  ])("%s", (_name, key, state, text) => {
    expect(keyState(key, NOW)).toBe(state);
    expect(statusText(key, NOW)).toBe(text);
  });
});

test.each([
  [["read"], "Read"],
  [["write"], "Save"],
  [["write", "read"], "Read and save"],
])("scopes %j", (scopes, text) => {
  expect(scopesText(scopes)).toBe(text);
});

test("last used", () => {
  expect(lastUsedText({}, NOW)).toBe("Never");
  expect(lastUsedText({ lastUsedAt: at("2027-01-01T09:05:00") }, NOW)).toBe(
    "1 Jan, 09:05",
  );
  expect(lastUsedText({ lastUsedAt: at("2026-12-31T19:52:00") }, NOW)).toBe(
    "31 Dec 2026, 19:52",
  );
});

describe("the settings of a key", () => {
  const KEY = {
    status: "active",
    scopes: ["read"],
    limitPerMinute: 60,
    createdAt: at("2026-12-01T12:00:00"),
  };
  const settings = (changes) =>
    Object.fromEntries(
      settingsFacts({ ...KEY, ...changes }, NOW).map(({ label, value }) => [
        label,
        value,
      ]),
    );

  test("a new key", () => {
    expect(settings()).toEqual({
      Can: "Read data",
      Limit: "60 requests a minute",
      Expires: "Never",
      Created: "1 December 2026",
      "Last used": "Never",
    });
  });

  test("a limit of one", () => {
    expect(settings({ limitPerMinute: 1 }).Limit).toBe("1 request a minute");
  });

  test("the year of the created date always shows", () => {
    const createdAt = at("2027-01-01T09:00:00");
    expect(settings({ createdAt }).Created).toBe("1 January 2027");
  });

  test("an end date says Expires before it and Expired after it", () => {
    expect(settings({ expiresAt: at("2027-01-10T12:00:00") })).toMatchObject({
      Expires: "10 Jan, 12:00",
    });
    expect(settings({ expiresAt: at("2026-12-31T12:00:00") })).toMatchObject({
      Expired: "31 Dec 2026, 12:00",
    });
  });
});

test("the count leaves out expired and revoked when there are none", () => {
  const expired = active(at("2026-12-31T12:00:00"));
  const revoked = { status: "revoked" };
  expect(countText([], NOW)).toBe("0 working");
  expect(countText([active(), active()], NOW)).toBe("2 working");
  expect(countText([active(), expired, revoked], NOW)).toBe(
    "1 working, 1 expired, 1 revoked",
  );
});

describe("finding keys", () => {
  const PAST = at("2026-12-31T12:00:00");
  const KEYS = [
    { name: "Rahul’s travel app", ...active() },
    { name: "Priya's farming app", ...active(at("2027-01-10T12:00:00")) },
    { name: "Expired app", ...active(PAST) },
    { name: "Old test key", status: "revoked" },
  ];
  const find = (filter) =>
    findKeys(KEYS, { show: "all", search: "", ...filter }, NOW).map(
      ({ name }) => name,
    );

  test("the filter shows an expired key only under All keys", () => {
    expect(find()).toHaveLength(4);
    expect(find({ show: "working" })).toEqual([
      "Rahul’s travel app",
      "Priya's farming app",
    ]);
    expect(find({ show: "revoked" })).toEqual(["Old test key"]);
  });

  test("the search ignores capitals, outer spaces and the kind of apostrophe", () => {
    expect(find({ search: " RAHUL'S " })).toEqual(["Rahul’s travel app"]);
    expect(find({ search: "priya’s" })).toEqual(["Priya's farming app"]);
    expect(find({ search: "  " })).toHaveLength(4);
  });

  test("filter and search work together", () => {
    expect(find({ show: "working", search: "app" })).toHaveLength(2);
    expect(find({ show: "revoked", search: "app" })).toEqual([]);
  });

  test("the title when nothing is found", () => {
    expect(nothingFoundTitle(" zebra ")).toBe("No key matches “zebra”");
    expect(nothingFoundTitle(" ")).toBe("No keys here");
  });
});

describe("checkNewKey", () => {
  const GOOD = { name: "Weather app", scopes: ["read"] };

  test("accepts good input", () => {
    expect(checkNewKey(GOOD)).toEqual({});
    expect(checkNewKey({ ...GOOD, name: "a".repeat(50) })).toEqual({});
  });

  test("finds every problem", () => {
    expect(checkNewKey({ name: "", scopes: [] })).toEqual({
      name: "Enter the app’s name.",
      form: "Let the key read data, save data or both.",
    });
    expect(checkNewKey({ ...GOOD, name: "a".repeat(51) })).toEqual({
      name: "Use at most 50 characters.",
    });
  });
});

describe("revoking a key", () => {
  const warning = (key) => revokeWarning({ name: "Shop", ...key }, NOW);
  const FUTURE = at("2027-01-02T12:00:00");
  const PAST = at("2026-12-31T12:00:00");

  test("the warning names the old key only while it works", () => {
    const without = "Shop will stop working at once. You can’t undo this.";
    expect(warning(active())).toBe(without);
    expect(warning({ ...active(), previousKeyExpiresAt: null })).toBe(without);
    expect(warning({ ...active(), previousKeyExpiresAt: PAST })).toBe(without);
    expect(warning({ ...active(), previousKeyExpiresAt: FUTURE })).toBe(
      "Shop will stop working at once, and so will its old key. You can’t undo this.",
    );
  });

  test("an expired key does not stop working now", () => {
    expect(warning({ ...active(PAST), previousKeyExpiresAt: FUTURE })).toBe(
      "Shop has already expired. You can’t undo this.",
    );
  });
});

test("the notice about the old key", () => {
  const notice = (key) =>
    oldKeyNotice({ previousKeyExpiresAt: at("2027-01-02T12:00:00"), ...key }, NOW);

  expect(notice(active())).toBe("The old key still works until 2 Jan, 12:00.");
  // The end date of the key counts for the old key too.
  expect(notice(active(at("2027-01-01T18:00:00")))).toBe(
    "The old key still works until 1 Jan, 18:00.",
  );
  expect(notice(active(at("2027-01-01T11:00:00")))).toBe(
    "There is still an old key. It stopped working when this key expired.",
  );
});

test.each([
  [RESULT_UNKNOWN, /don’t know if the key was revoked/],
  [SERVER_UNREACHABLE, /can’t reach the server/],
  ["NOT_FOUND", /couldn’t find this key/],
  ["INTERNAL_SERVER_ERROR", /include this number: 9f1c/],
])("explainChangeError: %s", (code, text) => {
  const error = new ApiError({ code, requestId: "9f1c" });
  expect(explainChangeError(error, "the key was revoked")).toMatch(text);
});

describe("explainCreateError", () => {
  const explain = (details) => explainCreateError(new ApiError(details));

  test("no answer: the key may have been made", () => {
    expect(explain({ code: RESULT_UNKNOWN }).form).toMatch(
      /Check the list before you try again/,
    );
  });

  test("the refresh before it got no answer: nothing was made", () => {
    expect(explain({ code: SERVER_UNREACHABLE }).form).toMatch(
      /can’t reach the server/,
    );
  });

  test("a refused name goes to the name field", () => {
    const errors = [{ field: "name", error: "Enter a name" }];
    expect(explain({ code: "VALIDATION_FAILED", errors })).toEqual({
      name: "Enter a name",
    });
  });

  test("any other error gives the number for a report", () => {
    expect(
      explain({ code: "INTERNAL_SERVER_ERROR", requestId: "9f1c" }),
    ).toEqual({
      form: "Something went wrong. Try again. If you report it, include this number: 9f1c",
    });
  });
});
