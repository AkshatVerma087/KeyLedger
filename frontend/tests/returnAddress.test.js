import { expect, test } from "vitest";
import {
  loginAddress,
  safeReturnAddress,
} from "../src/features/auth/returnAddress.js";

test.each([
  "/dashboard",
  "/keys",
  "/keys/65f0a1",
  "/logs?result=blocked&page=2",
  "/playground",
  "/profile",
])("accepts our page %s", (page) => {
  expect(safeReturnAddress(page)).toBe(page);
});

test.each([
  [null],
  [""],
  ["https://evil.com"],
  ["//evil.com"],
  ["//evil.com/dashboard"],
  ["/\\evil.com/dashboard"],
  ["\\\\evil.com/dashboard"],
  ["/\t/evil.com/dashboard"],
  ["/\n/evil.com/dashboard"],
  [" //evil.com/dashboard"],
  ["javascript:alert(1)"],
  ["/javascript:alert(1)"],
  ["data:text/html,x"],
  ["//"],
  ["dashboard"],
  ["/"],
  ["/auth"],
  ["/auth?next=/auth"],
  ["/logs/../auth"],
  ["/api/auth/me"],
  ["/v1/read/weather"],
  ["/nope"],
  ["/keys/1/2"],
  ["/keys//evil.com"],
])("refuses %j", (next) => {
  expect(safeReturnAddress(next)).toBe("/dashboard");
});

test.each(["/logs", "/keys/1", "/logs?result=blocked&page=2"])(
  "%s survives the trip through the login address",
  (page) => {
    const url = new URL(loginAddress(page), "http://x");
    expect(url.pathname).toBe("/auth");
    expect(safeReturnAddress(url.searchParams.get("next"))).toBe(page);
  },
);

test("the login address is easy to read", () => {
  expect(loginAddress("/logs")).toBe("/auth?next=/logs");
});
