import { ApiKey } from "../models/apiKeyModel.js";

export const createApiKey = (data) => ApiKey.create(data);

export const findUserApiKeys = (userId) => ApiKey.find({ userId }).sort({ createdAt: -1 });

export const revokeApiKey = (id, userId) => {
    return ApiKey.findOneAndUpdate(
        { _id: id, userId },
        { status: "revoked", $unset: { previousHash: 1, previousExpiresAt: 1 } },
        { returnDocument: "after"}
    );
};

export const findUserApiKey = (id, userId) => ApiKey.findOne({ _id: id, userId });

export const rotateApiKey = (id, currentHash, update) => {
  return ApiKey.findOneAndUpdate(
    { _id: id, keyHash: currentHash, status: "active" },
    update,
    { returnDocument: "after" }
  );
};

export const endPreviousKey = (id, userId) => {
  return ApiKey.findOneAndUpdate(
    { _id: id, userId },
    { $unset: { previousHash: 1, previousExpiresAt: 1 } }
  );
};

export const findApiKeyByHash = (hash) => {
    return ApiKey.findOne({
        $or: [
            { keyHash: hash },
            { previousHash: hash }
        ]
    })
}

export const markKeyUsed = (id) => ApiKey.updateOne({ _id: id }, { lastUsedAt: new Date() });
