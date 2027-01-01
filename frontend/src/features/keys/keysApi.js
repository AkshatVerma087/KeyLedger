import { api } from "../../lib/api.js";

// Newest first.
export async function listKeys({ signal }) {
  const { keys } = await api("/api/keys", { signal });
  return keys;
}

// Gives { key, fullKey }. The backend never shows fullKey again.
export const createKey = (details) =>
  api("/api/keys", { method: "POST", body: details });

// Gives { key, fullKey }, like createKey.
export const rotateKey = (id) =>
  api(`/api/keys/${id}/rotate`, { method: "POST" });

// Gives the revoked key. Revoking it twice does no harm.
export async function revokeKey(id) {
  const { key } = await api(`/api/keys/${id}/revoke`, { method: "POST" });
  return key;
}
