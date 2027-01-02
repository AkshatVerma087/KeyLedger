/*
  The filters of the Logs page live in the address, such as
  /logs?keyId=...&result=blocked&page=2. So a reload, Back and a shared link
  keep them.
*/

export const ALL = "all";

export const RESULTS = [
  { value: ALL, label: "All" },
  { value: "accepted", label: "Accepted" },
  { value: "blocked", label: "Blocked" },
];

// Anyone can type anything in an address. What the API would refuse is left
// out; see LogsQuery in docs/api.md.
export function readFilters(params) {
  const keyId = params.get("keyId") ?? "";
  const result = params.get("result");
  const page = params.get("page") ?? "";
  return {
    keyId: /^[a-f0-9]{24}$/.test(keyId) ? keyId : ALL,
    result: result === "accepted" || result === "blocked" ? result : ALL,
    page: /^[1-9]\d{0,8}$/.test(page) ? Number(page) : 1,
  };
}

// For the address and for the API: only what is not the default.
export function givenFilters({ keyId, result, page }) {
  const given = {};
  if (keyId !== ALL) given.keyId = keyId;
  if (result !== ALL) given.result = result;
  if (page > 1) given.page = page;
  return given;
}

export const isFiltered = ({ keyId, result }) =>
  keyId !== ALL || result !== ALL;

// The choices of the key menu. A key that is not in the list can still be in
// the address.
export function keyOptions(keys, keyId) {
  const options = [
    { value: ALL, label: "All keys" },
    ...keys.map(({ id, name }) => ({ value: id, label: name })),
  ];
  if (!options.some(({ value }) => value === keyId))
    options.push({ value: keyId, label: UNKNOWN_KEY });
  return options;
}

export const UNKNOWN_KEY = "Unknown key";
