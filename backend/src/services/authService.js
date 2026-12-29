import { config } from "../config/config.js";
import { NotFoundError, UnauthorizedError } from "../errors/AppError.js";
import { createSession, deleteSessionByRefreshHash, findActiveSession } from "../repositories/sessionRepository.js";
import { createUser, deleteUserById, findUserById, findUserWithPassword } from "../repositories/userRepository.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import { createAccessToken, createRefreshToken, hashToken, verifyAccessToken } from "../utils/tokens.js";


const DAY = 24 * 60 * 60 * 1000;

// Compared against when the username doesn't exist, so response time
// doesn't reveal which usernames are registered.
const dummyHash = await hashPassword(createRefreshToken());

async function startSession(userId) {
    const refreshToken = createRefreshToken();
    const expiresAt = new Date(Date.now() + config.auth.sessionDays * DAY);

    const session = await createSession({
        userId,
        refreshHash: hashToken(refreshToken),
        expiresAt,
    });

    const accessToken = createAccessToken(userId, session._id);

    return {
        accessToken,
        refreshToken,
        expiresAt,
    };
}

export async function signup({ username, password }) {
    const hashedPassword = await hashPassword(password);
    const user = await createUser({ username, password: hashedPassword });

    try {
        const tokens = await startSession(user._id);
        return { user, tokens };
    } catch (err) {
        // Don't leave an account behind that blocks the username on retry.
        await deleteUserById(user._id);
        throw err;
    }
}

export async function login({ username, password }) {
    const user = await findUserWithPassword(username);
    const isValid = await verifyPassword(password, user?.password ?? dummyHash);

    if (!user || !isValid) {
        throw new UnauthorizedError("Invalid username or password", "INVALID_CREDENTIALS");
    }

    const tokens = await startSession(user._id);
    return { user, tokens };
}

export async function logout(refreshToken) {
    if (!refreshToken) return;

    await deleteSessionByRefreshHash(hashToken(refreshToken));
}

export async function authenticate(accessToken) {
    let payload;
    try {
        payload = verifyAccessToken(accessToken);
    } catch {
        throw new UnauthorizedError("Please log in");
    }

    const session = await findActiveSession(payload.sid);
    if (!session) throw new UnauthorizedError("Please log in");

    return { userId: payload.sub, sessionId: payload.sid };
}

export async function getUser(userId) {
    const user = await findUserById(userId);
    if (!user) throw new NotFoundError("User not found", "USER_NOT_FOUND");

    return user;
}