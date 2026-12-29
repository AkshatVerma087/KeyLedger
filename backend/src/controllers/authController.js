import { toUserDto } from "../dto/userDto.js";
import * as authService from "../services/authService.js";
import { clearLoginAttempts } from "../services/loginLimitService.js";
import { clearAuthCookies, setAuthCookies } from "../utils/cookies.js";

export async function signup(req, res) {
    const { user, tokens } = await authService.signup(req.valid);

    setAuthCookies(res, tokens);
    res.status(201).json({
        user: toUserDto(user)
    });
}

export async function login(req, res) {
    const { user, tokens } = await authService.login(req.valid);
    await clearLoginAttempts(req.ip, user.username);

    setAuthCookies(res, tokens);
    res.status(200).json({
        user: toUserDto(user)
    });
}

export async function logout(req, res) {
    await authService.logout(req.cookies.refresh_token);

    clearAuthCookies(res);
    res.status(204).end();
}

export async function logoutAll(req, res) {
    await authService.logoutAll(req.auth.userId);

    clearAuthCookies(res);
    res.status(204).end();
}

export async function me(req, res) {
    const user = await authService.getUser(req.auth.userId);
    res.status(200).json({
        user: toUserDto(user)
    });
}

export async function refresh(req, res) {
  try {
    const tokens = await authService.refresh(req.cookies.refresh_token);
    setAuthCookies(res, tokens);
    res.status(204).end();
  } catch (err) {
    if (err.status === 401) clearAuthCookies(res);
    throw err;
  }
}