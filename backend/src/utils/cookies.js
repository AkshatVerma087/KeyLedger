import { config } from "../config/config.js";

const options = {
  httpOnly: true,
  sameSite: "strict",
  secure: config.primary.isProduction,
};

export function setAuthCookies(res, { accessToken, refreshToken, expiresAt }) {
  const accessMaxAge = config.auth.accessTokenMinutes * 60 * 1000;

  res.cookie("access_token", accessToken, { ...options, path: "/api", maxAge: accessMaxAge });
  res.cookie("refresh_token", refreshToken, { ...options, path: "/api/auth", expires: expiresAt });
}

export function clearAuthCookies(res) {
  res.clearCookie("access_token", { ...options, path: "/api" });
  res.clearCookie("refresh_token", { ...options, path: "/api/auth" });
}