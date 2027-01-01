import { expect, test } from "vitest";
import { formatCountdown } from "../src/lib/useCountdown.js";

test.each([
  [900, "15:00"],
  [65, "1:05"],
  [60, "1:00"],
  [59, "0:59"],
  [1, "0:01"],
])("%i seconds show as %s", (seconds, text) => {
  expect(formatCountdown(seconds)).toBe(text);
});
