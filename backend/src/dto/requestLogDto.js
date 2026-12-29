export const toRequestLogDto = (log) => ({
  id: log.id,
  keyId: String(log.keyId),
  method: log.method,
  path: log.path,
  status: log.status,
  latencyMs: log.latencyMs,
  createdAt: log.createdAt,
});
