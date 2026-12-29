import { z } from 'zod';

export const createKeySchema = z.strictObject({
    name: z.string().min(1, "Enter a name").max(50),
    scopes: z.array(z.enum(["read", "write"])).min(1, "Select at least one scope"),
    limitPerMinute: z.number().int().min(1, "Limit must be at least 1").max(1000, "Limit cannot exceed 1000"),
    expiresAt: z.coerce.date().refine((date) => date > new Date(), "Expiration date must be in the future").optional(),
})