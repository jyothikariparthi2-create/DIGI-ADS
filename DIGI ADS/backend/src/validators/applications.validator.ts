import { z } from 'zod';

export const submitJobApplicationSchema = z.object({
  education: z.string().trim().min(1).max(5000),
  workExperience: z.string().trim().max(10000),
  coverLetter: z.string().trim().max(5000),
  dataSharingConsent: z.literal('true'),
});

export const adminApplicationsQuerySchema = z.object({
  search: z.string().trim().max(200).default(''),
  status: z.enum(['all', 'Submitted', 'UnderReview', 'Shortlisted', 'Rejected', 'Hired']).default('all'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
});

export const applicationStatusSchema = z.object({
  status: z.enum(['Submitted', 'UnderReview', 'Shortlisted', 'Rejected', 'Hired']),
});

export const applicationFileParamsSchema = z.object({
  id: z.string().trim().min(1).max(128),
  kind: z.enum(['Resume', 'PaymentScreenshot']),
});

export type SubmitJobApplicationInput = z.infer<typeof submitJobApplicationSchema>;
export type AdminApplicationsQuery = z.infer<typeof adminApplicationsQuerySchema>;
