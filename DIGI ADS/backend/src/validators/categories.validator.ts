import { z } from 'zod';

export const categoryIdParamsSchema = z.object({
  id: z.string().trim().min(1),
});

export const categoryNameSchema = z.object({
  name: z.string().trim().min(1).max(100),
});

export type CategoryNameInput = z.infer<typeof categoryNameSchema>;
