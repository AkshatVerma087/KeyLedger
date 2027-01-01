import { api } from "../../lib/api.js";

// filters: { keyId, result, page }, all optional; see LogsQuery in docs/api.md.
// Gives { logs, page, totalPages }, newest first.
export function listLogs(filters, { signal }) {
  const given = Object.entries(filters).filter(([, value]) => value);
  return api(`/api/logs?${new URLSearchParams(given)}`, { signal });
}
