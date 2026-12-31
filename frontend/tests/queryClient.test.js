import { expect, test, vi } from "vitest";
import { ApiError } from "../src/lib/api.js";
import { queryClient, shouldRetry } from "../src/lib/queryClient.js";

test.each([
  ["no answer", { code: "SERVER_UNREACHABLE" }, true],
  ["a 500", { status: 500, code: "INTERNAL_SERVER_ERROR" }, true],
  ["a 401", { status: 401, code: "UNAUTHORIZED" }, false],
  ["a 404", { status: 404, code: "NOT_FOUND" }, false],
  ["a 429", { status: 429, code: "TOO_MANY_ATTEMPTS" }, false],
])("loading tries again after %s: %o %s", (_, error, expected) => {
  expect(shouldRetry(0, new ApiError(error))).toBe(expected);
});

test("at most two retries, and none for a mistake in our own code", () => {
  const error = new ApiError({ code: "SERVER_UNREACHABLE" });
  expect(shouldRetry(1, error)).toBe(true);
  expect(shouldRetry(2, error)).toBe(false);
  expect(shouldRetry(0, new TypeError("bug"))).toBe(false);
});

test("a change is sent once", async () => {
  const mutationFn = vi.fn(() =>
    Promise.reject(new ApiError({ code: "RESULT_UNKNOWN" })),
  );
  const mutation = queryClient.getMutationCache().build(queryClient, {
    ...queryClient.getDefaultOptions().mutations,
    mutationFn,
  });
  await expect(mutation.execute()).rejects.toThrow();
  expect(mutationFn).toHaveBeenCalledTimes(1);
});
