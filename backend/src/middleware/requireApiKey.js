import { checkKey, findKey } from "../services/apiKeyService.js";

export const requireApiKey = (scope) => async (req, res, next) => {
    const { apiKey, isOldKey } = await findKey(req.get("Authorization"));

    req.apiKey = apiKey;
    checkKey(apiKey, isOldKey, scope);
    next();
}