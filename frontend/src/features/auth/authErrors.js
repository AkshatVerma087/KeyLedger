import { RESULT_UNKNOWN, SERVER_UNREACHABLE } from "../../lib/api.js";

/*
  What we say when login, signup or logout goes wrong. checkFields and
  explainError are for the form. They return { username, password, form }, with
  only the messages there are. "form" is for a problem that does not belong to
  one field.
*/

const FIELDS = ["username", "password"];
const MAX_PASSWORD_BYTES = 72;

const byteLength = (text) => new TextEncoder().encode(text).length;

// Before sending. The signup rules are those of SignupBody in docs/api.md.
// Login asks only for something in each field: the backend does the rest.
export function checkFields(mode, { username, password }) {
  const isSignup = mode === "signup";
  const errors = {};

  if (!username) {
    errors.username = "Enter your username.";
  } else if (isSignup && (username.length < 3 || username.length > 30)) {
    errors.username = "Use 3 to 30 characters.";
  }

  if (!password) {
    errors.password = "Enter your password.";
  } else if (isSignup && password.length < 8) {
    errors.password = "Use at least 8 characters.";
  } else if (isSignup && byteLength(password) > MAX_PASSWORD_BYTES) {
    errors.password = "This password is too long. Use a shorter one.";
  }

  return errors;
}

// After a failed request.
export function explainError(mode, error) {
  switch (error.code) {
    case "USERNAME_TAKEN":
      return { username: "That username is taken. Try another one." };

    case "INVALID_CREDENTIALS":
      return { form: "Wrong username or password. Check both and try again." };

    case "TOO_MANY_ATTEMPTS":
      return {
        form: error.retryAfter
          ? `Too many tries. You can ${mode === "signup" ? "sign up" : "log in"} again when the timer ends.`
          : "Too many tries. Try again later.",
      };

    // The account may have been made, and then a second signup would only say
    // that the username is taken. A second login does no harm.
    case RESULT_UNKNOWN:
      return {
        form:
          mode === "signup"
            ? "We got no answer. Your account may be ready, so try to log in first."
            : "We can’t reach the server. Check your connection and try again.",
      };

    case "VALIDATION_FAILED": {
      const errors = fieldErrors(error.errors);
      if (Object.keys(errors).length > 0) return errors;
    }
  }
  return { form: somethingWentWrong(error.requestId) };
}

// After a failed logout, here or everywhere. Without an answer we do not know
// if the session ended, so the message must not promise either.
export function explainLogoutError(error) {
  switch (error.code) {
    case RESULT_UNKNOWN:
      return "We got no answer, so you may still be logged in. Check your connection and try again.";
    case SERVER_UNREACHABLE:
      return "We can’t reach the server, so you’re still logged in. Check your connection and try again.";
  }
  return `You’re still logged in. ${somethingWentWrong(error.requestId)}`;
}

// The first message of each field that the form has.
function fieldErrors(list) {
  const errors = {};
  for (const { field, error } of list) {
    if (FIELDS.includes(field)) errors[field] ??= error;
  }
  return errors;
}

const somethingWentWrong = (requestId) =>
  "Something went wrong. Try again." +
  (requestId ? ` If you report it, include this number: ${requestId}` : "");
