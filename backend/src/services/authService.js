import { config } from "../config/config.js";
import { ConflictError, NotFoundError, UnauthorizedError } from "../errors/AppError.js";
import { logger } from "../logger/logger.js";
import { createSession, deleteSessionById, deleteSessionByRefreshHash, deleteSessionsByUserId, findActiveSession, findSessionByUsedHash, rotateSession } from "../repositories/sessionRepository.js";
import { createUser, deleteUserById, findUserById, findUserWithPassword } from "../repositories/userRepository.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import { createAccessToken, createRefreshToken, hashToken, verifyAccessToken } from "../utils/tokens.js";


const REFRESH_GRACE = 10 * 1000;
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

export async function logoutAll(userId) {
    await deleteSessionsByUserId(userId);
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

export async function refresh(oldToken) {
  if (!oldToken) throw new UnauthorizedError("Please log in");

  const oldHash = hashToken(oldToken);
  const refreshToken = createRefreshToken();
  const session = await rotateSession(oldHash, hashToken(refreshToken));

  if (session) {
    const accessToken = createAccessToken(String(session.userId), session.id);
    return { accessToken, refreshToken, expiresAt: session.expiresAt };
  }

  await checkReuse(oldHash);
  throw new UnauthorizedError("Please log in");
}

async function checkReuse(oldHash) {
  const session = await findSessionByUsedHash(oldHash);
  if (!session) return;

  const isLatest = session.usedHashes.at(-1) === oldHash;
  const isRecent = Date.now() - session.lastRotatedAt.getTime() < REFRESH_GRACE;

  if (isLatest && isRecent) {
    throw new ConflictError("Already refreshed, try again", "REFRESH_IN_PROGRESS");
  }

  logger.warn({ sessionId: session.id }, "Refresh token reused, ending session");
  await deleteSessionById(session.id);
}