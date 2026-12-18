import { z } from 'zod';

export const updateSiteSettingsSchema = z.object({
  siteName: z.string().trim().min(1).max(120),
  contactEmail: z.string().trim().email().max(254),
  phoneNumber: z.string().trim().min(3).max(32),
  enableExternalRedirects: z.boolean(),
});

export type UpdateSiteSettingsInput = z.infer<typeof updateSiteSettingsSchema>;
