import { z } from 'zod';

const dateOnly = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a YYYY-MM-DD date.')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, 'Enter a valid calendar date.');

const externalUrl = z.string().url().refine((value) => {
  const protocol = new URL(value).protocol;
  return protocol === 'http:' || protocol === 'https:';
}, 'Use an HTTP or HTTPS URL.');

const walkInFields = {
  slug: z.string().trim().min(1).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().trim().min(1).max(200),
  companyId: z.string().trim().min(1).max(128),
  interviewDate: dateOnly,
  interviewTime: z.string().trim().min(1).max(100),
  venue: z.string().trim().min(1).max(500),
  city: z.string().trim().min(1).max(120),
  experienceRange: z.string().trim().min(1).max(100),
  requiredSkills: z.array(z.string().trim().min(1).max(100)).max(50).default([]),
  contactPerson: z.string().trim().max(200).optional(),
  officialNotificationUrl: externalUrl,
  status: z.enum(['published', 'draft', 'expired', 'archived']),
  salaryRange: z.string().trim().max(100).optional(),
  description: z.string().trim().max(20000).optional(),
  postedDate: z.union([dateOnly, z.literal('')]).optional(),
  lastDateToAttend: z.union([dateOnly, z.literal('')]).optional(),
  category: z.string().trim().max(100).optional(),
  documentsRequired: z.array(z.string().trim().min(1).max(200)).max(50).default([]),
  interviewProcess: z.string().trim().max(10000).optional(),
};

export const createWalkInSchema = z.object(walkInFields);

export const updateWalkInSchema = z.object(walkInFields).partial().refine(
  (walkIn) => Object.keys(walkIn).length > 0,
  { message: 'Provide at least one walk-in interview field to update.' },
);

export const walkInIdParamsSchema = z.object({
  id: z.string().trim().min(1).max(128),
});

export const walkInSlugParamsSchema = z.object({
  slug: z.string().trim().min(1).max(160),
});

export type CreateWalkInInput = z.infer<typeof createWalkInSchema>;
export type UpdateWalkInInput = z.infer<typeof updateWalkInSchema>;
