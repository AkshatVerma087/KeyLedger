import crypto from "node:crypto";
import { ConflictError, NotFoundError, ForbiddenError, UnauthorizedError } from "../errors/AppError.js";
import { createApiKey, endPreviousKey, findApiKeyByHash, findUserApiKey, findUserApiKeys, revokeApiKey, rotateApiKey } from "../repositories/apiKeyRepository.js";
import { hashToken } from "../utils/tokens.js";

const DAY = 24 * 60 * 60 * 1000;

const generateKey = () => {
    return "al_live_" + crypto.randomBytes(32).toString("base64url");
}

export async function createKey(userId, input) {
    const fullKey = generateKey();
    const apiKey = await createApiKey({
        ...input,
        userId,
        prefix: fullKey.slice(0, 12),
        keyHash: hashToken(fullKey),
    });

    return { apiKey, fullKey };
}

export async function listKeys(userId) {
    return await findUserApiKeys(userId);
}

export async function revokeKey(userId, keyId) {
    const apiKey = await revokeApiKey(keyId, userId);
    if (!apiKey) {
        throw new NotFoundError("API key not found");
    }

    return apiKey;
}

export async function rotateKey(id, userId) {
  const current = await findUserApiKey(id, userId);
  if (!current) throw new NotFoundError("Key not found");

  const isExpired = current.expiresAt && current.expiresAt <= new Date();
  if (current.status !== "active" || isExpired) {
    throw new ConflictError("Only active keys can be rotated", "KEY_NOT_ACTIVE");
  }

  const fullKey = generateKey();
  const apiKey = await rotateApiKey(id, current.keyHash, {
    keyHash: hashToken(fullKey),
    prefix: fullKey.slice(0, 12),
    previousHash: current.keyHash,
    previousExpiresAt: new Date(Date.now() + DAY),
  });
  if (!apiKey) throw new ConflictError("Key was just changed, try again", "KEY_CHANGED");

  return { apiKey, fullKey };
}

export async function endOldKey(id, userId) {
  const apiKey = await endPreviousKey(id, userId);
  if (!apiKey) throw new NotFoundError("Key not found");
}

export async function findKey(authorization) {
  const fullKey = authorization?.match(/^Bearer (.+)$/i)?.[1];
  if (!fullKey) throw new UnauthorizedError("API key is missing", "MISSING_KEY");

  const hash = hashToken(fullKey);
  const apiKey = await findApiKeyByHash(hash);
  if (!apiKey) throw new UnauthorizedError("API key is not valid", "INVALID_KEY");

  return { apiKey, isOldKey: apiKey.keyHash !== hash };
}

export function checkKey(apiKey, isOldKey, scope) {
  const now = new Date();
  const isExpired = apiKey.expiresAt && apiKey.expiresAt <= now;
  const isOldKeyExpired = isOldKey && apiKey.previousExpiresAt <= now;

  if (apiKey.status === "revoked") {
    throw new UnauthorizedError("API key was revoked", "KEY_REVOKED");
  }
  if (isExpired || isOldKeyExpired) {
    throw new UnauthorizedError("API key has expired", "KEY_EXPIRED");
  }
  if (!apiKey.scopes.includes(scope)) {
    throw new ForbiddenError(`This key does not have ${scope} access`, "SCOPE_NOT_ALLOWED");
  }
}