import { z } from 'zod';

const optionalHttpUrl = z.string().trim().max(2048).refine((value) => {
  if (!value) return true;
  try {
    const protocol = new URL(value).protocol;
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}, 'Use an HTTP or HTTPS URL.');

const companyFields = {
  name: z.string().trim().min(1).max(200),
  contactEmail: z.preprocess(
    (value) => typeof value === 'string' && value.trim() === '' ? null : value,
    z.string().trim().email().max(254).nullable(),
  ),
  industry: z.string().trim().min(1).max(120),
  headquarters: z.string().trim().min(1).max(200),
  website: optionalHttpUrl,
  size: z.string().trim().max(100),
  foundedYear: z.number().int().min(1800).max(new Date().getFullYear()),
  description: z.string().trim().max(20000),
  logo: optionalHttpUrl,
  isVerified: z.boolean(),
};

export const createCompanySchema = z.object(companyFields);

export const updateCompanySchema = z.object(companyFields).partial().refine(
  (company) => Object.keys(company).length > 0,
  { message: 'Provide at least one company field to update.' },
);

export const companyIdParamsSchema = z.object({
  id: z.string().trim().min(1).max(128),
});

export const companySlugParamsSchema = z.object({
  slug: z.string().trim().min(1).max(200),
});

export type CreateCompanyInput = z.infer<typeof createCompanySchema>;
export type UpdateCompanyInput = z.infer<typeof updateCompanySchema>;
