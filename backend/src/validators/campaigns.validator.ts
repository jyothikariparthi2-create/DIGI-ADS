import { z } from 'zod';

const dateOnly = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a YYYY-MM-DD date.')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, 'Enter a valid calendar date.');

const httpUrl = z.string().trim().url().refine((value) => {
  const protocol = new URL(value).protocol;
  return protocol === 'http:' || protocol === 'https:';
}, 'Use an HTTP or HTTPS URL.');

const optionalHttpUrl = z.union([z.literal(''), httpUrl]).optional();
const optionalText = z.string().trim().max(20000).optional();
const optionalCategory = z.string().trim().max(120).optional();

const campaignFields = {
  slug: z.string().trim().min(1).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().trim().min(1).max(200),
  companyId: z.string().trim().min(1).max(128),
  bannerImage: optionalHttpUrl,
  description: z.string().trim().min(1).max(20000),
  fullDescription: optionalText,
  startDate: dateOnly,
  endDate: dateOnly,
  locations: z.array(z.string().trim().min(1).max(200)).max(50).default([]),
  recruitmentMode: z.enum(['Online', 'Walk-in', 'Hybrid']),
  jobRoles: z.array(z.string().trim().min(1).max(200)).max(100).default([]),
  numberOfOpenings: z.number().int().min(0).optional(),
  experienceRange: z.string().trim().min(1).max(100),
  eligibilityCriteria: z.array(z.string().trim().min(1).max(1000)).max(100).default([]),
  requiredSkills: z.array(z.string().trim().min(1).max(100)).max(100).default([]),
  recruitmentProcess: optionalText,
  officialApplicationUrl: optionalHttpUrl,
  isFeatured: z.boolean(),
  status: z.enum(['published', 'draft', 'expired', 'archived']),
  campaignStatus: z.enum(['upcoming', 'active', 'completed']).optional(),
  postedDate: dateOnly,
  category: optionalCategory,
};

export const createCampaignSchema = z.object(campaignFields).refine(
  (campaign) => campaign.endDate >= campaign.startDate,
  { path: ['endDate'], message: 'End date cannot be before the start date.' },
);

export const updateCampaignSchema = z.object(campaignFields).partial().refine(
  (campaign) => Object.keys(campaign).length > 0,
  { message: 'Provide at least one campaign field to update.' },
).refine(
  (campaign) => !campaign.startDate || !campaign.endDate || campaign.endDate >= campaign.startDate,
  { path: ['endDate'], message: 'End date cannot be before the start date.' },
);

export const campaignIdParamsSchema = z.object({
  id: z.string().trim().min(1).max(128),
});

export const campaignSlugParamsSchema = z.object({
  slug: z.string().trim().min(1).max(160),
});

export type CreateCampaignInput = z.infer<typeof createCampaignSchema>;
export type UpdateCampaignInput = z.infer<typeof updateCampaignSchema>;
