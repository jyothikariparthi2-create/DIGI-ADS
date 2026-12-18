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

const internshipFields = {
  slug: z.string().trim().min(1).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().trim().min(1).max(200),
  companyId: z.string().trim().min(1).max(128),
  stipend: z.string().trim().min(1).max(100),
  duration: z.string().trim().min(1).max(100),
  location: z.string().trim().min(1).max(200),
  workMode: z.enum(['On-site', 'Remote', 'Hybrid']),
  category: z.string().trim().min(1).max(100),
  requiredSkills: z.array(z.string().trim().min(1).max(100)).max(50).default([]),
  postedDate: dateOnly,
  applicationDeadline: dateOnly,
  officialApplicationUrl: externalUrl,
  status: z.enum(['published', 'draft', 'expired', 'archived']),
};

export const createInternshipSchema = z.object(internshipFields).refine(
  (internship) => internship.applicationDeadline >= internship.postedDate,
  {
    path: ['applicationDeadline'],
    message: 'Application deadline cannot be before the posted date.',
  },
);

export const updateInternshipSchema = z.object(internshipFields).partial().refine(
  (internship) => Object.keys(internship).length > 0,
  { message: 'Provide at least one internship field to update.' },
).refine(
  (internship) => !internship.postedDate || !internship.applicationDeadline
    || internship.applicationDeadline >= internship.postedDate,
  {
    path: ['applicationDeadline'],
    message: 'Application deadline cannot be before the posted date.',
  },
);

export const internshipIdParamsSchema = z.object({
  id: z.string().trim().min(1).max(128),
});

export const internshipSlugParamsSchema = z.object({
  slug: z.string().trim().min(1).max(160),
});

export type CreateInternshipInput = z.infer<typeof createInternshipSchema>;
export type UpdateInternshipInput = z.infer<typeof updateInternshipSchema>;
