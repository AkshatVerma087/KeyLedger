import { describe, expect, test } from "vitest";
import {
  ALL,
  givenFilters,
  isFiltered,
  keyOptions,
  readFilters,
} from "../src/features/logs/logFilters.js";

const ID = "65a1b2c3d4e5f60718293a4b";
const read = (address) => readFilters(new URLSearchParams(address));
const NONE = { keyId: ALL, result: ALL, page: 1 };

describe("the filters in the address", () => {
  test("good values", () => {
    expect(read(`keyId=${ID}&result=blocked&page=12`)).toEqual({
      keyId: ID,
      result: "blocked",
      page: 12,
    });
    expect(read("")).toEqual(NONE);
  });

  test.each([
    "keyId=nope&result=maybe&page=0",
    `keyId=${ID.toUpperCase()}`,
    `keyId=${ID}0`,
    "page=-1",
    "page=1.5",
    "page=1e3",
    "page=two",
    "page=99999999999999999999",
  ])("%s is left out, because the API would refuse it", (address) => {
    expect(read(address)).toEqual(NONE);
  });

  test("the address gets only what is not the default", () => {
    expect(givenFilters(NONE)).toEqual({});
    expect(givenFilters({ keyId: ID, result: "accepted", page: 2 })).toEqual({
      keyId: ID,
      result: "accepted",
      page: 2,
    });
  });

  test("the page is not a filter", () => {
    expect(isFiltered({ ...NONE, page: 4 })).toBe(false);
    expect(isFiltered({ ...NONE, result: "blocked" })).toBe(true);
  });
});

test("the key menu also shows a key that is not in the list", () => {
  const keys = [{ id: ID, name: "Shop" }];
  expect(keyOptions(keys, ALL).map(({ label }) => label)).toEqual([
    "All keys",
    "Shop",
  ]);
  expect(keyOptions(keys, "other").at(-1)).toEqual({
    value: "other",
    label: "Unknown key",
  });
});
