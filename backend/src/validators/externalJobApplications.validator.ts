import { z } from 'zod';

const trackingToken = z.string().uuid();

export const beginExternalJobApplicationSchema = z.object({
  jobSlug: z.string().trim().min(1).max(160),
  trackingToken,
});

export const externalJobApplicationStatusSchema = z.object({
  trackingToken,
});

export const externalJobApplicationWebhookSchema = z.object({
  trackingToken,
});
