import { z } from 'zod';

const entityId = z.string().trim().min(1).max(128);

export const viewEventSchema = z.object({
  entityType: z.enum(['job', 'campaign', 'advertisement']),
  entityId,
});

export const clickEventSchema = z.object({
  entityType: z.enum(['job', 'internship', 'walk-in', 'drive', 'campaign', 'advertisement', 'promo-ad', 'job-posting']),
  entityId,
});
