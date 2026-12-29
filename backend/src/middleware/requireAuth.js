import { authenticate } from "../services/authService.js";

export async function requireAuth(req, res, next) {
  req.auth = await authenticate(req.cookies.access_token);
  next();
}