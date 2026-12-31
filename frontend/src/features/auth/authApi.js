import { api, sendLogout } from "../../lib/api.js";

// UNAUTHORIZED: not logged in. USER_NOT_FOUND: the account is gone.
const NOBODY = ["UNAUTHORIZED", "USER_NOT_FOUND"];

// The current user, or null when nobody is logged in.
export async function getMe({ signal }) {
  try {
    const { user } = await api("/api/auth/me", { signal });
    return user;
  } catch (error) {
    if (NOBODY.includes(error.code)) return null;
    throw error;
  }
}

async function enter(path, { username, password }) {
  const { user } = await api(path, {
    method: "POST",
    body: { username, password },
    refresh: false,
  });
  return user;
}

export const login = (details) => enter("/api/auth/login", details);
export const signup = (details) => enter("/api/auth/signup", details);

export const logout = () => sendLogout();
export const logoutEverywhere = () =>
  api("/api/auth/logout-all", { method: "POST" });
