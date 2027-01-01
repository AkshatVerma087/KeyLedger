import { describe, expect, test } from "vitest";
import {
  checkFields,
  explainError,
  explainLogoutError,
} from "../src/features/auth/authErrors.js";
import {
  ApiError,
  RESULT_UNKNOWN,
  SERVER_UNREACHABLE,
} from "../src/lib/api.js";

const GOOD = { username: "sam", password: "12345678" };

describe("checkFields", () => {
  test.each(["login", "signup"])("%s needs both fields", (mode) => {
    expect(checkFields(mode, { username: "", password: "" })).toEqual({
      username: "Enter your username.",
      password: "Enter your password.",
    });
  });

  test("login leaves the other rules to the backend", () => {
    expect(checkFields("login", { username: "a", password: "b" })).toEqual({});
    expect(
      checkFields("login", {
        username: "a".repeat(31),
        password: "b".repeat(73),
      }),
    ).toEqual({});
  });

  test.each([
    [2, false],
    [3, true],
    [30, true],
    [31, false],
  ])("signup with a username of %i characters", (length, isGood) => {
    const errors = checkFields("signup", {
      ...GOOD,
      username: "a".repeat(length),
    });
    expect(errors).toEqual(
      isGood ? {} : { username: "Use 3 to 30 characters." },
    );
  });

  test.each([
    ["7 characters", "a".repeat(7), "Use at least 8 characters."],
    ["8 characters", "a".repeat(8), undefined],
    ["72 bytes", "a".repeat(72), undefined],
    [
      "73 bytes",
      "a".repeat(73),
      "This password is too long. Use a shorter one.",
    ],
    ["72 bytes in 24 characters", "€".repeat(24), undefined],
    [
      "75 bytes in 25 characters",
      "€".repeat(25),
      "This password is too long. Use a shorter one.",
    ],
  ])("signup with a password of %s", (_name, password, message) => {
    expect(checkFields("signup", { ...GOOD, password }).password).toBe(message);
  });
});

describe("explainError", () => {
  const explain = (mode, details) => explainError(mode, new ApiError(details));

  test("a taken username belongs to the username field", () => {
    expect(explain("signup", { code: "USERNAME_TAKEN" })).toEqual({
      username: "That username is taken. Try another one.",
    });
  });

  test("a wrong login does not say which field is wrong", () => {
    expect(explain("login", { code: "INVALID_CREDENTIALS" })).toEqual({
      form: "Wrong username or password. Check both and try again.",
    });
  });

  test("refused input goes to its field, the first message of each", () => {
    const errors = [
      { field: "password", error: "First" },
      { field: "password", error: "Second" },
      { field: "username", error: "Third" },
      { field: "", error: "Unknown field" },
    ];
    expect(explain("signup", { code: "VALIDATION_FAILED", errors })).toEqual({
      password: "First",
      username: "Third",
    });
  });

  test("refused input without a field of ours still shows a message", () => {
    const errors = [{ field: "", error: "Unknown field" }];
    expect(explain("signup", { code: "VALIDATION_FAILED", errors })).toEqual({
      form: "Something went wrong. Try again.",
    });
  });

  test.each([
    ["login", 900, "You can log in again when the timer ends."],
    ["signup", 900, "You can sign up again when the timer ends."],
    ["login", undefined, "Try again later."],
  ])("too many tries on %s, %s seconds left", (mode, retryAfter, when) => {
    expect(explain(mode, { code: "TOO_MANY_ATTEMPTS", retryAfter })).toEqual({
      form: `Too many tries. ${when}`,
    });
  });

  test("no answer: signup suggests logging in, login does not", () => {
    expect(explain("signup", { code: RESULT_UNKNOWN }).form).toMatch(
      /try to log in/,
    );
    expect(explain("login", { code: RESULT_UNKNOWN }).form).toMatch(
      /can’t reach the server/,
    );
  });

  test("any other error gives the number for a report", () => {
    expect(
      explain("login", { code: "INTERNAL_SERVER_ERROR", requestId: "9f1c" }),
    ).toEqual({
      form: "Something went wrong. Try again. If you report it, include this number: 9f1c",
    });
  });
});

describe("explainLogoutError", () => {
  const explain = (details) => explainLogoutError(new ApiError(details));

  test("no answer: we do not know if the session ended", () => {
    expect(explain({ code: RESULT_UNKNOWN })).toMatch(/may still be logged in/);
  });

  test("the refresh before it got no answer: nothing was ended", () => {
    expect(explain({ code: SERVER_UNREACHABLE })).toMatch(
      /you’re still logged in/,
    );
  });

  test("the server refused: still logged in, with the number", () => {
    expect(
      explain({ code: "INTERNAL_SERVER_ERROR", requestId: "9f1c" }),
    ).toBe(
      "You’re still logged in. Something went wrong. Try again. If you report it, include this number: 9f1c",
    );
  });
});
