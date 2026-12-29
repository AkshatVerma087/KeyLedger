import { Session } from "../models/sessionModel.js";

export const createSession = (data) => Session.create(data);

// MongoDB removes expired sessions with a delay, so check expiresAt as well.
export const findActiveSession = (id) => Session.findOne({ _id: id, expiresAt: { $gt: new Date() } });

export const deleteSessionByRefreshHash = (refreshHash) => Session.deleteOne({ refreshHash });