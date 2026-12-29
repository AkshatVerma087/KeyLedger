import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { config } from "../config/config.js";

const { jwtSecret, accessTokenMinutes } = config.auth;

export const createAccessToken = (userId, sessionId) => {
    return jwt.sign({
        sub: userId,
        sid: sessionId,
    }, jwtSecret, { expiresIn: accessTokenMinutes * 60 });
}

export const verifyAccessToken = (token) => {
    return jwt.verify(token, jwtSecret, { algorithms: ["HS256"] });
}


export const createRefreshToken = () => {
    return crypto.randomBytes(32).toString("base64url");
}

export const hashToken = (token) => {
    return crypto.createHash("sha256").update(token).digest("hex");
}