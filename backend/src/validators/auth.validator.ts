import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email().transform((email) => email.toLowerCase()),
  password: z.string().min(6),
});

export const updateAdminProfileSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateAdminProfileInput = z.infer<typeof updateAdminProfileSchema>;
