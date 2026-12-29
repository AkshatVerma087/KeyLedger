import { Session } from "../models/sessionModel.js";

export const createSession = (data) => Session.create(data);

// MongoDB removes expired sessions with a delay, so check expiresAt as well.
export const findActiveSession = (id) => Session.findOne({ _id: id, expiresAt: { $gt: new Date() } });

export const deleteSessionByRefreshHash = (refreshHash) => Session.deleteOne({ refreshHash });

export const rotateSession = (oldHash, newHash) => {
  const now = new Date();
  return Session.findOneAndUpdate(
    { refreshHash: oldHash, expiresAt: { $gt: now } },
    { $set: { refreshHash: newHash, lastRotatedAt: now }, $push: { usedHashes: oldHash } }
  );
};

export const findSessionByUsedHash = (hash) => Session.findOne({ usedHashes: hash });

export const deleteSessionById = (id) => Session.findByIdAndDelete(id);

export const deleteSessionsByUserId = (userId) => Session.deleteMany({ userId });