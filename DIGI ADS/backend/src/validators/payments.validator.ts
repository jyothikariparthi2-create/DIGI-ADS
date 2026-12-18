import { z } from 'zod';

const accessToken = z.string().regex(/^[A-Za-z0-9_-]{40,100}$/);

export const createPaymentOrderSchema = z.object({
  slug: z.string().trim().min(1).max(160),
  candidateName: z.string().trim().min(1).max(120),
  candidateEmail: z.string().trim().email().max(254),
  candidateMobile: z.string().trim().regex(/^\+?[1-9]\d{9,14}$/),
  termsAccepted: z.literal(true),
  refundPolicyAccepted: z.literal(true),
  accessToken,
  idempotencyKey: z.string().uuid(),
});

export const paymentIdParamsSchema = z.object({
  id: z.string().trim().min(1).max(128),
});

export const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().trim().min(1).max(128),
  razorpay_payment_id: z.string().trim().min(1).max(128),
  razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/i),
});

export const phonePePaymentReferenceSchema = z.object({
  reference: z.string().trim().min(6).max(64).regex(/^[A-Za-z0-9-]+$/),
});

export const reviewPhonePePaymentSchema = z.object({
  action: z.enum(['approve', 'reject']),
  note: z.string().trim().max(500).optional(),
});

export const paymentHistorySchema = z.object({
  accessTokens: z.array(accessToken).min(1).max(20),
});

export const adminPaymentsQuerySchema = z.object({
  search: z.string().trim().max(200).default(''),
  status: z.enum(['all', 'Created', 'Pending', 'Successful', 'Failed', 'Cancelled', 'Refunded']).default('all'),
  jobId: z.string().trim().max(128).optional(),
  from: z.string().date().optional(),
  to: z.string().date().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export type CreatePaymentOrderInput = z.infer<typeof createPaymentOrderSchema>;
export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;
