import { z } from "zod";

export const usageSchema = z.strictObject({
  days: z.enum(["7", "14", "30"]).default("7").transform(Number),
});

export const logsSchema = z.strictObject({
  keyId: z.string().regex(/^[a-f0-9]{24}$/, "Invalid key ID").optional(),
  result: z.enum(["accepted", "blocked"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
});
