import { countIpAttempt, countUserAttempt } from "../services/loginLimitService.js";

export async function limitSignup(req, res, next) {
  await countIpAttempt(req.ip);
  next();
}

export async function limitLogin(req, res, next) {
  await countUserAttempt(req.ip, req.valid.username);
  await countIpAttempt(req.ip);
  next();
}
