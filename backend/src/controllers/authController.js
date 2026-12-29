import { toUserDto } from "../dto/userDto.js";
import * as authService from "../services/authService.js";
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

export async function me(req, res) {
    const user = await authService.getUser(req.auth.userId);
    res.status(200).json({
        user: toUserDto(user)
    });
}