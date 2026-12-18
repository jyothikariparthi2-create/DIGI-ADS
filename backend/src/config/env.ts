import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  CORS_ORIGIN: z.string().url().default('http://localhost:5173'),
  DATABASE_URL: z.string().url(),
  DIRECT_URL: z.string().url(),
  JWT_ACCESS_TOKEN_SECRET: z.string().min(32),
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
  PAYMENT_MODE: z.enum(['phonepe_manual', 'razorpay']).default('phonepe_manual'),
  PHONEPE_PAYMENT_QR_IMAGE_URL: z.string().trim().min(1).default('/phonepe-payment-qr.png'),
  PAYMENT_CANDIDATE_REFERENCE_SECRET: z.preprocess(
    (value) => typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().min(32).optional(),
  ),
  PAYMENTS_LIVE_ENABLED: z.stringbool().default(false),
  PAYMENT_REFUND_POLICY_TEXT: z.preprocess(
    (value) => typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().trim().min(1).optional(),
  ),
  SMTP_HOST: z.preprocess(
    (value) => typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().trim().min(1).optional(),
  ),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
  SMTP_SECURE: z.stringbool().default(false),
  SMTP_USER: z.preprocess(
    (value) => typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().trim().min(1).optional(),
  ),
  SMTP_PASSWORD: z.preprocess(
    (value) => typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().min(1).optional(),
  ),
  SMTP_FROM: z.preprocess(
    (value) => typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().trim().min(1).optional(),
  ),
  GOOGLE_FORM_URL: z.string().url().default(
    'https://docs.google.com/forms/d/e/1FAIpQLSewVu-Oe5Sy-8Czsj10cuxtgZvb4jE6XRtb0atd-9vtbIxOjQ/viewform',
  ),
  GOOGLE_FORM_TRACKING_ENTRY_ID: z.preprocess(
    (value) => typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().regex(/^\d+$/).optional(),
  ),
  GOOGLE_FORM_WEBHOOK_SECRET: z.preprocess(
    (value) => typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().min(32).optional(),
  ),
  JOB_POSTING_GOOGLE_FORM_URL: z.string().url().default(
    'https://forms.gle/cb6ij3p4bemgkNqq9',
  ),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  const issues = parsedEnv.error.issues.map(({ path, message }) => ({
    variable: path.join('.'),
    message,
  }));
  console.error('Invalid backend environment configuration:', issues);
  throw new Error('Backend environment configuration is invalid.');
}

export const env = parsedEnv.data;
