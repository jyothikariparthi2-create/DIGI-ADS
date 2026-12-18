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

const driveFields = {
  slug: z.string().trim().min(1).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().trim().min(1).max(200),
  companyId: z.string().trim().min(1).max(128),
  bannerImage: z.union([externalUrl, z.literal('')]).optional(),
  driveDate: dateOnly,
  locations: z.array(z.string().trim().min(1).max(160)).max(50),
  eligibleBatches: z.array(z.string().trim().min(1).max(120)).max(50),
  rolesCount: z.number().int().min(0),
  description: z.string().trim().min(1).max(20000),
  officialRegistrationUrl: externalUrl,
  status: z.enum(['published', 'draft', 'expired', 'archived']),
};

export const createDriveSchema = z.object(driveFields);

export const updateDriveSchema = z.object(driveFields).partial().refine(
  (drive) => Object.keys(drive).length > 0,
  { message: 'Provide at least one recruitment drive field to update.' },
);

export const driveIdParamsSchema = z.object({
  id: z.string().trim().min(1).max(128),
});

export const driveSlugParamsSchema = z.object({
  slug: z.string().trim().min(1).max(160),
});

export type CreateDriveInput = z.infer<typeof createDriveSchema>;
export type UpdateDriveInput = z.infer<typeof updateDriveSchema>;
