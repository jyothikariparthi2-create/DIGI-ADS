import { z } from 'zod';

const httpUrl = z.string().trim().url().refine((value) => {
  const protocol = new URL(value).protocol;
  return protocol === 'http:' || protocol === 'https:';
}, 'Use an HTTP or HTTPS URL.');

const imageSource = z.string()
  .trim()
  .max(900_000, 'Base64 images must be 900 KB or smaller.')
  .refine((value) => {
    if (/^data:/i.test(value)) {
      return /^data:image\/(?:jpeg|png|gif|webp);base64,(?=[A-Za-z0-9+/])(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/i.test(value);
    }
    try {
      const protocol = new URL(value).protocol;
      return protocol === 'http:' || protocol === 'https:';
    } catch {
      return false;
    }
  }, 'Use an HTTP(S) image URL or a base64 PNG, JPEG, GIF, or WebP image.');

const optionalHttpUrl = z.union([z.literal(''), httpUrl]).optional();

const dateOnly = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a YYYY-MM-DD date.')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, 'Enter a valid calendar date.');

const promotionalAdFields = {
  title: z.string().trim().min(1).max(200),
  subtitle: z.string().trim().max(500),
  advertiserName: z.string().trim().min(1).max(200),
  imageUrl: imageSource,
  targetUrl: httpUrl,
  placement: z.enum(['hero-banner', 'sidebar', 'feed-inline']),
  isActive: z.boolean(),
};

const promotionFields = {
  slug: z.string().trim().min(1).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().trim().min(1).max(200),
  organizationName: z.string().trim().min(1).max(200),
  bannerImage: httpUrl,
  thumbnailImage: optionalHttpUrl,
  description: z.string().trim().min(1).max(20000),
  fullDescription: z.string().trim().max(50000).optional(),
  category: z.string().trim().min(1).max(120),
  benefits: z.array(z.string().trim().min(1).max(500)).max(80),
  startDate: dateOnly,
  expiryDate: dateOnly,
  externalUrl: optionalHttpUrl,
  isFeatured: z.boolean(),
  status: z.enum(['published', 'draft', 'expired', 'archived']),
  postedDate: dateOnly,
};

export const createPromotionalAdSchema = z.object(promotionalAdFields);
export const updatePromotionalAdSchema = z.object(promotionalAdFields).partial().refine(
  (value) => Object.keys(value).length > 0,
  { message: 'Provide at least one advertisement field to update.' },
);

export const createPromotionSchema = z.object(promotionFields).refine(
  (value) => value.expiryDate >= value.startDate,
  { path: ['expiryDate'], message: 'Expiry date cannot be before the start date.' },
);
export const updatePromotionSchema = z.object(promotionFields).partial().refine(
  (value) => Object.keys(value).length > 0,
  { message: 'Provide at least one promotion field to update.' },
).refine(
  (value) => !value.startDate || !value.expiryDate || value.expiryDate >= value.startDate,
  { path: ['expiryDate'], message: 'Expiry date cannot be before the start date.' },
);

export const advertisementIdParamsSchema = z.object({
  id: z.string().trim().min(1).max(128),
});

export const advertisementSlugParamsSchema = z.object({
  slug: z.string().trim().min(1).max(160),
});

export type CreatePromotionalAdInput = z.infer<typeof createPromotionalAdSchema>;
export type UpdatePromotionalAdInput = z.infer<typeof updatePromotionalAdSchema>;
export type CreatePromotionInput = z.infer<typeof createPromotionSchema>;
export type UpdatePromotionInput = z.infer<typeof updatePromotionSchema>;
