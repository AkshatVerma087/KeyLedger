import { z } from 'zod'; 

export const signupSchema = z.strictObject({
    username: z.string().min(3).max(30),
    password: z
    .string()
    .min(8, "Use at least 8 characters")
    .refine((value) => Buffer.byteLength(value) <= 72, "Password is too long"),
});

export const loginSchema = z.strictObject({
    username: z.string().min(1, "Username is required"),
    password: z.string().min(1, "Password is required"),
});