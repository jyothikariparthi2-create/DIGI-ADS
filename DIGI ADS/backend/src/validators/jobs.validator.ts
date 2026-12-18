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

const jobFields = {
  slug: z.string().trim().min(1).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().trim().min(1).max(200),
  companyId: z.string().trim().min(1).max(128),
  description: z.string().trim().min(1).max(20000),
  responsibilities: z.array(z.string().trim().min(1).max(500)).max(50),
  requiredSkills: z.array(z.string().trim().min(1).max(100)).max(50),
  qualifications: z.array(z.string().trim().min(1).max(500)).max(50),
  experienceRange: z.string().trim().min(1).max(100),
  salaryRange: z.string().trim().min(1).max(100),
  location: z.string().trim().min(1).max(200),
  employmentType: z.enum(['Full-time', 'Part-time', 'Contract', 'Internship', 'Temporary']),
  workMode: z.enum(['On-site', 'Remote', 'Hybrid']),
  category: z.string().trim().min(1).max(100),
  postedDate: dateOnly,
  applicationDeadline: dateOnly,
  officialApplicationUrl: externalUrl,
  isFeatured: z.boolean(),
  status: z.enum(['published', 'draft', 'expired', 'archived']),
};

export const createJobSchema = z.object(jobFields).refine(
  (job) => job.applicationDeadline >= job.postedDate,
  {
    path: ['applicationDeadline'],
    message: 'Application deadline cannot be before the posted date.',
  },
);

export const updateJobSchema = z.object(jobFields).partial().refine(
  (job) => Object.keys(job).length > 0,
  { message: 'Provide at least one job field to update.' },
).refine(
  (job) => !job.postedDate || !job.applicationDeadline
    || job.applicationDeadline >= job.postedDate,
  {
    path: ['applicationDeadline'],
    message: 'Application deadline cannot be before the posted date.',
  },
);

export const listAdminJobsSchema = z.object({
  search: z.string().trim().max(200).default(''),
  status: z.enum(['all', 'published', 'draft', 'expired', 'archived']).default('all'),
  category: z.string().trim().min(1).max(100).optional(),
  featured: z.enum(['featured', 'standard']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
});

export const jobIdParamsSchema = z.object({
  id: z.string().trim().min(1).max(128),
});

export const jobSlugParamsSchema = z.object({
  slug: z.string().trim().min(1).max(160),
});

export type CreateJobInput = z.infer<typeof createJobSchema>;
export type UpdateJobInput = z.infer<typeof updateJobSchema>;
export type ListAdminJobsQuery = z.infer<typeof listAdminJobsSchema>;
