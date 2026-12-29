const isFuture = (date) => date > new Date();


export const toApiKeyDto = (apiKey) => ({
    id: apiKey.id,
    name: apiKey.name,
    prefix: apiKey.prefix,
    scopes: apiKey.scopes,
    limitPerMinute: apiKey.limitPerMinute,
    status: apiKey.status,
    expiresAt: apiKey.expiresAt,
    previousKeyExpiresAt: isFuture(apiKey.previousExpiresAt) ? apiKey.previousExpiresAt : null,
    lastUsedAt: apiKey.lastUsedAt,
    createdAt: apiKey.createdAt,
});