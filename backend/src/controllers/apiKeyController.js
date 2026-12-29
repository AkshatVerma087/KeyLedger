import { toApiKeyDto } from "../dto/apiKeyDto.js";
import * as apiKeyService from "../services/apiKeyService.js";

export async function createKey(req, res) {
  const { apiKey, fullKey } = await apiKeyService.createKey(req.auth.userId, req.valid);
  res.status(201).json({ key: toApiKeyDto(apiKey), fullKey });
}

export async function listKeys(req, res) {
  const apiKeys = await apiKeyService.listKeys(req.auth.userId);
  res.json({ keys: apiKeys.map(toApiKeyDto) });
}

export async function revokeKey(req, res) {
  const apiKey = await apiKeyService.revokeKey(req.auth.userId, req.params.id);
  res.json({ key: toApiKeyDto(apiKey) });
}

export async function rotateKey(req, res) {
  const { apiKey, fullKey } = await apiKeyService.rotateKey(req.params.id, req.auth.userId);
  res.json({ key: toApiKeyDto(apiKey), fullKey });
}

export async function endOldKey(req, res) {
  await apiKeyService.endOldKey(req.params.id, req.auth.userId);
  res.status(204).end();
}