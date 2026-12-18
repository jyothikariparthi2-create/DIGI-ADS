import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { Prisma } from '../generated/prisma/client.js';
import { env } from '../config/env.js';
import { prisma } from '../prisma/client.js';
import type {
  adminPaymentsQuerySchema,
  CreatePaymentOrderInput,
  VerifyPaymentInput,
} from '../validators/payments.validator.js';
import type { z } from 'zod';

const APPLICATION_FEE_PAISE = 20_000;
const CURRENCY = 'INR';

type AdminPaymentsQuery = z.infer<typeof adminPaymentsQuerySchema>;

export class PaymentNotFoundError extends Error {}
export class PaymentConflictError extends Error {}
export class PaymentConfigurationError extends Error {}
export class PaymentGatewayError extends Error {}
export class PaymentValidationError extends Error {}

function credentialsAvailable(): boolean {
  return Boolean(
    env.PAYMENTS_LIVE_ENABLED
    && env.RAZORPAY_KEY_ID
    && env.RAZORPAY_KEY_SECRET
    && env.RAZORPAY_WEBHOOK_SECRET
    && env.PAYMENT_CANDIDATE_REFERENCE_SECRET
    && env.PAYMENT_REFUND_POLICY_TEXT,
  );
}

export async function getPaymentConfiguration() {
  const manualPaymentConfigured = Boolean(
    env.PAYMENT_CANDIDATE_REFERENCE_SECRET && env.PAYMENT_REFUND_POLICY_TEXT,
  );
  const configured = env.PAYMENT_MODE === 'phonepe_manual'
    ? manualPaymentConfigured
    : credentialsAvailable();
  const siteSettings = await prisma.siteSettings.findUnique({
    where: { id: 'global' },
    select: { enableExternalRedirects: true, contactEmail: true },
  });
  return {
    configured,
    paymentMode: env.PAYMENT_MODE,
    paymentQrImageUrl: env.PAYMENT_MODE === 'phonepe_manual'
      ? env.PHONEPE_PAYMENT_QR_IMAGE_URL
      : null,
    externalRedirectsEnabled: siteSettings?.enableExternalRedirects ?? true,
    supportEmail: siteSettings?.contactEmail ?? null,
    amount: APPLICATION_FEE_PAISE,
    currency: CURRENCY,
    notice: 'Digital Ads charges a ₹200 platform application fee for each eligible job application. The application form opens only after payment is verified. Payment does not guarantee selection, an interview, or employment.',
    refundPolicyText: env.PAYMENT_REFUND_POLICY_TEXT ?? null,
    publicKeyId: env.PAYMENT_MODE === 'razorpay' && configured ? env.RAZORPAY_KEY_ID : null,
  };
}

function requireCredentials() {
  if (!credentialsAvailable()) {
    throw new PaymentConfigurationError(
      'Live payments are not enabled. Gateway credentials and an owner-confirmed refund policy are required.',
    );
  }
  return {
    keyId: env.RAZORPAY_KEY_ID!,
    keySecret: env.RAZORPAY_KEY_SECRET!,
  };
}

function hmacHex(secret: string, value: string): string {
  return createHmac('sha256', secret).update(value).digest('hex');
}

function safeEqualHex(expected: string, actual: string): boolean {
  if (!/^[a-f0-9]+$/i.test(actual) || expected.length !== actual.length) return false;
  return timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(actual, 'hex'));
}

function tokenHash(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function candidateReference(email: string, mobile: string): string {
  return hmacHex(env.PAYMENT_CANDIDATE_REFERENCE_SECRET!, `${email.toLowerCase()}|${mobile}`);
}

function validApplicationUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (url.protocol === 'https:' || url.protocol === 'http:') && Boolean(url.hostname);
  } catch {
    return false;
  }
}

function activeApplication(job: {
  status: string;
  applicationDeadline: Date;
}): boolean {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return job.status === 'published'
    && job.applicationDeadline >= today;
}

async function razorpayRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const { keyId, keySecret } = requireCredentials();
  const response = await fetch(`https://api.razorpay.com/v1${path}`, {
    ...init,
    headers: {
      Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`,
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });
  const result = await response.json().catch(() => null) as
    | { error?: { description?: string }; id?: string; amount?: number; currency?: string; status?: string; order_id?: string }
    | null;
  if (!response.ok || !result) {
    throw new PaymentGatewayError(
      result?.error?.description ?? 'The payment provider request failed.',
    );
  }
  return result as T;
}

function toPublicTransaction(transaction: {
  id: string;
  candidateName: string;
  candidateEmail: string;
  candidateMobile: string;
  jobTitle: string;
  companyName: string;
  applicationFee: number;
  currency: string;
  paymentMethod: 'PhonePeManual' | 'Razorpay';
  manualPaymentReference: string | null;
  manualPaymentSubmittedAt: Date | null;
  manualPaymentReviewNote: string | null;
  gatewayPaymentId: string | null;
  paymentStatus: string;
  paymentTimestamp: Date | null;
  receiptReference: string;
  createdAt: Date;
}) {
  return {
    id: transaction.id,
    candidateName: transaction.candidateName,
    candidateEmail: transaction.candidateEmail,
    candidateMobile: transaction.candidateMobile,
    jobTitle: transaction.jobTitle,
    companyName: transaction.companyName,
    amount: transaction.applicationFee,
    currency: transaction.currency,
    paymentMethod: transaction.paymentMethod,
    manualPaymentReference: transaction.manualPaymentReference,
    manualPaymentSubmittedAt: transaction.manualPaymentSubmittedAt,
    manualPaymentReviewNote: transaction.manualPaymentReviewNote,
    transactionId: transaction.gatewayPaymentId ?? transaction.id,
    status: transaction.paymentStatus,
    paymentTimestamp: transaction.paymentTimestamp,
    receiptReference: transaction.receiptReference,
    createdAt: transaction.createdAt,
  };
}

export async function createPaymentOrder(input: CreatePaymentOrderInput) {
  const paymentMethod = env.PAYMENT_MODE === 'phonepe_manual' ? 'PhonePeManual' : 'Razorpay';
  if (paymentMethod === 'Razorpay') {
    requireCredentials();
  } else if (!env.PAYMENT_CANDIDATE_REFERENCE_SECRET || !env.PAYMENT_REFUND_POLICY_TEXT) {
    throw new PaymentConfigurationError(
      'Manual QR payments require a stable candidate reference secret and an owner-confirmed refund policy.',
    );
  }
  const email = input.candidateEmail.toLowerCase();
  const mobile = input.candidateMobile;
  const job = await prisma.jobAdvertisement.findFirst({
    where: { slug: input.slug },
    include: { company: { select: { id: true, name: true } } },
  });
  if (!job || !activeApplication(job)) {
    throw new PaymentValidationError('This job is unavailable, expired, or has an invalid application URL.');
  }
  if (job.employmentType === 'Internship') {
    throw new PaymentValidationError('Internship applications do not use the job application fee.');
  }

  const reference = candidateReference(email, mobile);
  const hashedToken = tokenHash(input.accessToken);
  const existing = await prisma.paymentTransaction.findUnique({
    where: { candidateReference_jobId: { candidateReference: reference, jobId: job.id } },
  });
  if (existing) {
    if (!safeEqualHex(existing.lookupTokenHash, hashedToken)) {
      throw new PaymentConflictError(
        'A transaction already exists for these contact details. Continue from the original payment session or payment history.',
      );
    }
    if (existing.paymentStatus === 'Successful') {
      return { alreadySuccessful: true, transaction: toPublicTransaction(existing) };
    }
    if (existing.paymentMethod === 'PhonePeManual') {
      return {
        alreadySuccessful: false,
        paymentMethod: existing.paymentMethod,
        transactionId: existing.id,
        receiptReference: existing.receiptReference,
        amount: existing.applicationFee,
        currency: existing.currency,
      };
    }
    requireCredentials();
    if (!existing.gatewayOrderId) {
      const staleCreated = existing.paymentStatus === 'Created'
        && existing.updatedAt.getTime() < Date.now() - 60_000;
      if (existing.paymentStatus !== 'Failed' && !staleCreated) {
        throw new PaymentConflictError('The payment order is still being prepared. Please retry shortly.');
      }
      const claim = await prisma.paymentTransaction.updateMany({
        where: {
          id: existing.id,
          paymentStatus: existing.paymentStatus,
          gatewayOrderId: null,
          ...(staleCreated ? { updatedAt: { lte: new Date(Date.now() - 60_000) } } : {}),
        },
        data: { paymentStatus: 'Created' },
      });
      if (claim.count === 0) {
        throw new PaymentConflictError('The payment order is still being prepared. Please retry shortly.');
      }
      try {
        const order = await razorpayRequest<{ id: string }>('/orders', {
          method: 'POST',
          body: JSON.stringify({
            amount: APPLICATION_FEE_PAISE,
            currency: CURRENCY,
            receipt: existing.receiptReference,
            notes: { transaction_id: existing.id, job_id: job.id },
          }),
        });
        const updated = await prisma.paymentTransaction.update({
          where: { id: existing.id },
          data: { gatewayOrderId: order.id, paymentStatus: 'Pending' },
        });
        return {
          alreadySuccessful: false,
          transactionId: updated.id,
          receiptReference: updated.receiptReference,
          orderId: order.id,
          amount: updated.applicationFee,
          currency: updated.currency,
          keyId: requireCredentials().keyId,
        };
      } catch (error: unknown) {
        await prisma.paymentTransaction.update({
          where: { id: existing.id },
          data: { paymentStatus: 'Failed' },
        });
        throw error;
      }
    }
    return {
      alreadySuccessful: false,
      transactionId: existing.id,
      receiptReference: existing.receiptReference,
      orderId: existing.gatewayOrderId,
      amount: existing.applicationFee,
      currency: existing.currency,
      keyId: requireCredentials().keyId,
    };
  }

  const repeatedKey = await prisma.paymentTransaction.findUnique({
    where: { idempotencyKey: input.idempotencyKey },
    select: { id: true },
  });
  if (repeatedKey) {
    throw new PaymentConflictError('This payment request has already been processed.');
  }

  const receiptReference = `DA-${Date.now()}-${randomBytes(5).toString('hex').toUpperCase()}`;
  let transaction;
  try {
    transaction = await prisma.paymentTransaction.create({
      data: {
        candidateReference: reference,
        candidateName: input.candidateName,
        candidateEmail: email,
        candidateMobile: mobile,
        jobId: job.id,
        jobTitle: job.title,
        companyId: job.companyId,
        companyName: job.company.name,
        applicationFee: APPLICATION_FEE_PAISE,
        currency: CURRENCY,
        termsAcceptedAt: new Date(),
        refundPolicyAcceptedAt: new Date(),
        refundPolicySnapshot: env.PAYMENT_REFUND_POLICY_TEXT!,
        paymentMethod,
        paymentStatus: 'Created',
        externalApplicationUrl: job.officialApplicationUrl,
        receiptReference,
        lookupTokenHash: hashedToken,
        idempotencyKey: input.idempotencyKey,
      },
    });
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new PaymentConflictError('A payment transaction for this job already exists. Retry with its original payment session.');
    }
    throw error;
  }

  if (paymentMethod === 'PhonePeManual') {
    return {
      alreadySuccessful: false,
      paymentMethod,
      transactionId: transaction.id,
      receiptReference: transaction.receiptReference,
      amount: transaction.applicationFee,
      currency: transaction.currency,
    };
  }

  try {
    const order = await razorpayRequest<{ id: string }>('/orders', {
      method: 'POST',
      body: JSON.stringify({
        amount: APPLICATION_FEE_PAISE,
        currency: CURRENCY,
        receipt: receiptReference,
        notes: { transaction_id: transaction.id, job_id: job.id },
      }),
    });
    const updated = await prisma.paymentTransaction.update({
      where: { id: transaction.id },
      data: { gatewayOrderId: order.id, paymentStatus: 'Pending' },
    });
    return {
      alreadySuccessful: false,
      transactionId: updated.id,
      receiptReference: updated.receiptReference,
      orderId: order.id,
      amount: updated.applicationFee,
      currency: updated.currency,
      keyId: requireCredentials().keyId,
    };
  } catch (error: unknown) {
    await prisma.paymentTransaction.update({
      where: { id: transaction.id },
      data: { paymentStatus: 'Failed' },
    });
    throw error;
  }
}

export async function getAuthorizedTransaction(id: string, accessToken: string) {
  const transaction = await prisma.paymentTransaction.findUnique({ where: { id } });
  if (!transaction || !safeEqualHex(transaction.lookupTokenHash, tokenHash(accessToken))) {
    throw new PaymentNotFoundError('Payment transaction not found.');
  }
  return transaction;
}

export async function getPaymentStatus(id: string, accessToken: string) {
  const transaction = await getAuthorizedTransaction(id, accessToken);
  return toPublicTransaction(transaction);
}

export async function getPaidJobApplicationDetails(id: string, accessToken: string) {
  const transaction = await getAuthorizedTransaction(id, accessToken);
  if (transaction.paymentStatus !== 'Successful') {
    throw new PaymentConflictError('Job application details are available after payment verification.');
  }
  const job = await prisma.jobAdvertisement.findUnique({
    where: { id: transaction.jobId },
    include: { company: { select: { name: true, logo: true, isVerified: true } } },
  });
  if (!job) throw new PaymentNotFoundError('The job details are no longer available.');
  return {
    id: job.id,
    slug: job.slug,
    title: job.title,
    companyId: job.companyId,
    companyName: job.company.name,
    companyLogo: job.company.logo,
    companyIsVerified: job.company.isVerified,
    description: job.description,
    responsibilities: job.responsibilities,
    requiredSkills: job.requiredSkills,
    qualifications: job.qualifications,
    experienceRange: job.experienceRange,
    salaryRange: job.salaryRange,
    location: job.location,
    employmentType: job.employmentType,
    workMode: job.workMode,
    category: job.category,
    postedDate: job.postedDate.toISOString().slice(0, 10),
    applicationDeadline: job.applicationDeadline.toISOString().slice(0, 10),
    officialApplicationUrl: job.officialApplicationUrl,
    isFeatured: job.isFeatured,
    status: job.status,
    viewCount: job.viewCount,
    externalApplyClickCount: 0,
  };
}

export async function submitPhonePePaymentReference(
  id: string,
  accessToken: string,
  referenceInput: string,
) {
  const transaction = await getAuthorizedTransaction(id, accessToken);
  if (transaction.paymentMethod !== 'PhonePeManual') {
    throw new PaymentConflictError('This transaction does not use manual PhonePe payment.');
  }
  const reference = referenceInput.trim().toUpperCase();
  if (
    transaction.paymentStatus === 'Pending'
    && transaction.manualPaymentReference === reference
  ) {
    return toPublicTransaction(transaction);
  }
  if (transaction.paymentStatus !== 'Created' && transaction.paymentStatus !== 'Failed') {
    throw new PaymentConflictError('A payment reference can only be submitted for a new or rejected payment.');
  }

  try {
    const updated = await prisma.paymentTransaction.updateMany({
      where: {
        id,
        paymentMethod: 'PhonePeManual',
        paymentStatus: transaction.paymentStatus,
      },
      data: {
        paymentStatus: 'Pending',
        manualPaymentReference: reference,
        manualPaymentSubmittedAt: new Date(),
        manualPaymentReviewedAt: null,
        manualPaymentReviewedById: null,
        manualPaymentReviewNote: null,
      },
    });
    if (updated.count === 0) {
      throw new PaymentConflictError('The payment status changed. Refresh and try again.');
    }
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new PaymentConflictError('This UPI transaction reference has already been submitted.');
    }
    throw error;
  }
  return getPaymentStatus(id, accessToken);
}

export async function reviewPhonePePayment(
  id: string,
  action: 'approve' | 'reject',
  reviewerId: string,
  reviewNote?: string,
) {
  const transaction = await prisma.paymentTransaction.findUnique({ where: { id } });
  if (!transaction) throw new PaymentNotFoundError('Payment transaction not found.');
  if (
    transaction.paymentMethod !== 'PhonePeManual'
    || transaction.paymentStatus !== 'Pending'
    || !transaction.manualPaymentReference
  ) {
    throw new PaymentConflictError('Only submitted PhonePe payments can be reviewed.');
  }

  const approved = action === 'approve';
  const result = await prisma.paymentTransaction.updateMany({
    where: {
      id,
      paymentMethod: 'PhonePeManual',
      paymentStatus: 'Pending',
      manualPaymentReference: transaction.manualPaymentReference,
    },
    data: {
      paymentStatus: approved ? 'Successful' : 'Failed',
      paymentTimestamp: approved ? new Date() : null,
      manualPaymentReviewedAt: new Date(),
      manualPaymentReviewedById: reviewerId,
      manualPaymentReviewNote: reviewNote?.trim() || null,
    },
  });
  if (result.count === 0) {
    throw new PaymentConflictError('This payment was already reviewed. Refresh the payment list.');
  }
  const updated = await prisma.paymentTransaction.findUniqueOrThrow({ where: { id } });
  return toPublicTransaction(updated);
}

export async function verifyPayment(
  id: string,
  accessToken: string,
  input: VerifyPaymentInput,
) {
  const transaction = await getAuthorizedTransaction(id, accessToken);
  if (!transaction.gatewayOrderId || input.razorpay_order_id !== transaction.gatewayOrderId) {
    throw new PaymentValidationError('The payment order does not match this transaction.');
  }
  if (transaction.paymentStatus === 'Successful') {
    return toPublicTransaction(transaction);
  }
  const { keySecret } = requireCredentials();
  const signature = hmacHex(keySecret, `${transaction.gatewayOrderId}|${input.razorpay_payment_id}`);
  if (!safeEqualHex(signature, input.razorpay_signature)) {
    throw new PaymentValidationError('Payment signature verification failed.');
  }

  const payment = await razorpayRequest<{
    id: string;
    order_id: string;
    amount: number;
    currency: string;
    status: string;
  }>(`/payments/${encodeURIComponent(input.razorpay_payment_id)}`);
  if (
    payment.order_id !== transaction.gatewayOrderId
    || payment.amount !== transaction.applicationFee
    || payment.currency !== transaction.currency
  ) {
    throw new PaymentValidationError('The provider payment details do not match this transaction.');
  }

  if (payment.status !== 'captured') {
    if (payment.status === 'failed') {
      await prisma.paymentTransaction.updateMany({
        where: { id, paymentStatus: { in: ['Created', 'Pending'] } },
        data: { paymentStatus: 'Failed', gatewayPaymentId: payment.id },
      });
    }
    return getPaymentStatus(id, accessToken);
  }

  const updated = await prisma.paymentTransaction.update({
    where: { id },
    data: {
      gatewayPaymentId: payment.id,
      paymentStatus: 'Successful',
      paymentTimestamp: new Date(),
    },
  });
  return toPublicTransaction(updated);
}

export async function markPaymentCancelled(id: string, accessToken: string) {
  const transaction = await getAuthorizedTransaction(id, accessToken);
  if (transaction.paymentMethod === 'PhonePeManual') {
    throw new PaymentConflictError('Manual UPI payments cannot be cancelled from the browser.');
  }
  await prisma.paymentTransaction.updateMany({
    where: {
      id,
      paymentMethod: 'Razorpay',
      paymentStatus: { in: ['Created', 'Pending'] },
      gatewayPaymentId: null,
    },
    data: { paymentStatus: 'Cancelled' },
  });
  return getPaymentStatus(id, accessToken);
}

export async function getSecurePaymentHistory(accessTokens: string[]) {
  const hashes = [...new Set(accessTokens.map(tokenHash))];
  const transactions = await prisma.paymentTransaction.findMany({
    where: { lookupTokenHash: { in: hashes } },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      lookupTokenHash: true,
      candidateName: true,
      candidateEmail: true,
      candidateMobile: true,
      jobTitle: true,
      companyName: true,
      applicationFee: true,
      currency: true,
      paymentMethod: true,
      manualPaymentReference: true,
      manualPaymentSubmittedAt: true,
      manualPaymentReviewNote: true,
      gatewayPaymentId: true,
      paymentStatus: true,
      paymentTimestamp: true,
      receiptReference: true,
      createdAt: true,
    },
  });
  return transactions.map(toPublicTransaction);
}

export async function getSecureReceipt(id: string, accessToken: string) {
  const transaction = await getAuthorizedTransaction(id, accessToken);
  if (transaction.paymentStatus !== 'Successful' && transaction.paymentStatus !== 'Refunded') {
    throw new PaymentConflictError('A receipt is available only after successful payment.');
  }
  return toPublicTransaction(transaction);
}

export async function trackEmployerRedirect(id: string, accessToken: string) {
  const transaction = await getAuthorizedTransaction(id, accessToken);
  if (transaction.paymentStatus !== 'Successful' || !validApplicationUrl(transaction.externalApplicationUrl)) {
    throw new PaymentConflictError('Employer application access is available only after verified payment.');
  }
  const siteSettings = await prisma.siteSettings.findUnique({
    where: { id: 'global' },
    select: { enableExternalRedirects: true },
  });
  if (siteSettings?.enableExternalRedirects === false) {
    throw new PaymentConflictError('External application redirects are currently disabled by the administrator.');
  }
  await prisma.clickEvent.create({
    data: {
      entityType: 'job',
      entityId: transaction.jobId,
      targetUrl: transaction.externalApplicationUrl,
    },
  });
  return { url: transaction.externalApplicationUrl };
}

export async function processPaymentWebhook(
  rawBody: Buffer,
  signature: string | undefined,
  eventBody: unknown,
) {
  if (!env.RAZORPAY_WEBHOOK_SECRET) {
    throw new PaymentConfigurationError('Payment webhook verification is not configured.');
  }
  const expected = hmacHex(env.RAZORPAY_WEBHOOK_SECRET, rawBody.toString('utf8'));
  if (!signature || !safeEqualHex(expected, signature)) {
    throw new PaymentValidationError('Invalid payment webhook signature.');
  }
  if (typeof eventBody !== 'object' || eventBody === null) return;
  const event = eventBody as {
    event?: unknown;
    payload?: { payment?: { entity?: Record<string, unknown> } };
  };
  if (event.event === 'refund.processed' || event.event === 'refund.failed') {
    const refund = eventBody as {
      payload?: { refund?: { entity?: Record<string, unknown> } };
    };
    const refundEntity = refund.payload?.refund?.entity;
    if (!refundEntity || typeof refundEntity.payment_id !== 'string' || typeof refundEntity.id !== 'string') return;
    const processed = event.event === 'refund.processed';
    await prisma.paymentTransaction.updateMany({
      where: {
        gatewayPaymentId: refundEntity.payment_id,
        OR: [{ gatewayRefundId: null }, { gatewayRefundId: refundEntity.id }],
      },
      data: processed
        ? { gatewayRefundId: refundEntity.id, refundStatus: 'Processed', paymentStatus: 'Refunded' }
        : { gatewayRefundId: refundEntity.id, refundStatus: 'Failed' },
    });
    return;
  }

  const payment = event.payload?.payment?.entity;
  if (!payment || typeof payment.order_id !== 'string' || typeof payment.id !== 'string') return;
  if (
    payment.amount !== APPLICATION_FEE_PAISE
    || payment.currency !== CURRENCY
  ) {
    throw new PaymentValidationError('Webhook amount or currency does not match the application fee.');
  }

  if (event.event === 'payment.captured') {
    await prisma.paymentTransaction.updateMany({
      where: {
        gatewayOrderId: payment.order_id,
        applicationFee: APPLICATION_FEE_PAISE,
        currency: CURRENCY,
        paymentStatus: { not: 'Refunded' },
      },
      data: {
        gatewayPaymentId: payment.id,
        paymentStatus: 'Successful',
        paymentTimestamp: new Date(),
      },
    });
  } else if (event.event === 'payment.failed') {
    await prisma.paymentTransaction.updateMany({
      where: {
        gatewayOrderId: payment.order_id,
        paymentStatus: { in: ['Created', 'Pending'] },
      },
      data: { gatewayPaymentId: payment.id, paymentStatus: 'Failed' },
    });
  }
}

export async function listAdminPayments(query: AdminPaymentsQuery) {
  const where: Prisma.PaymentTransactionWhereInput = {};
  if (query.status !== 'all') where.paymentStatus = query.status;
  if (query.jobId) where.jobId = query.jobId;
  if (query.from || query.to) {
    where.createdAt = {
      ...(query.from ? { gte: new Date(`${query.from}T00:00:00.000Z`) } : {}),
      ...(query.to ? { lte: new Date(`${query.to}T23:59:59.999Z`) } : {}),
    };
  }
  if (query.search) {
    where.OR = [
      { id: { contains: query.search, mode: 'insensitive' } },
      { gatewayPaymentId: { contains: query.search, mode: 'insensitive' } },
      { gatewayOrderId: { contains: query.search, mode: 'insensitive' } },
      { manualPaymentReference: { contains: query.search, mode: 'insensitive' } },
      { receiptReference: { contains: query.search, mode: 'insensitive' } },
      { jobTitle: { contains: query.search, mode: 'insensitive' } },
    ];
  }
  const [total, items, grouped] = await Promise.all([
    prisma.paymentTransaction.count({ where }),
    prisma.paymentTransaction.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      select: {
        id: true,
        candidateReference: true,
        candidateName: true,
        candidateEmail: true,
        candidateMobile: true,
        jobId: true,
        jobTitle: true,
        companyName: true,
        applicationFee: true,
        currency: true,
        gatewayOrderId: true,
        gatewayPaymentId: true,
        paymentMethod: true,
        manualPaymentReference: true,
        manualPaymentSubmittedAt: true,
        manualPaymentReviewedAt: true,
        manualPaymentReviewNote: true,
        manualPaymentReviewer: { select: { name: true } },
        paymentStatus: true,
        paymentTimestamp: true,
        receiptReference: true,
        refundStatus: true,
        gatewayRefundId: true,
        createdAt: true,
      },
    }),
    prisma.paymentTransaction.groupBy({
      by: ['paymentStatus'],
      _count: { _all: true },
      _sum: { applicationFee: true },
    }),
  ]);
  const totals = {
    collected: grouped.find(({ paymentStatus }) => paymentStatus === 'Successful')?._sum.applicationFee ?? 0,
    successful: grouped.find(({ paymentStatus }) => paymentStatus === 'Successful')?._count._all ?? 0,
    failed: grouped.find(({ paymentStatus }) => paymentStatus === 'Failed')?._count._all ?? 0,
    pending: grouped.filter(({ paymentStatus }) => paymentStatus === 'Pending' || paymentStatus === 'Created')
      .reduce((sum, group) => sum + group._count._all, 0),
    refunds: grouped.find(({ paymentStatus }) => paymentStatus === 'Refunded')?._sum.applicationFee ?? 0,
  };
  return { items, total, totalPages: Math.ceil(total / query.pageSize), totals };
}

export async function initiateRefund(id: string) {
  requireCredentials();
  const transaction = await prisma.paymentTransaction.findUnique({ where: { id } });
  if (!transaction) throw new PaymentNotFoundError('Payment transaction not found.');
  if (transaction.paymentStatus !== 'Successful' || !transaction.gatewayPaymentId) {
    throw new PaymentConflictError('Only successful payments can be refunded.');
  }
  if (transaction.refundStatus === 'Processed') {
    throw new PaymentConflictError('This payment has already been refunded.');
  }
  if (transaction.refundStatus === 'Requested' || transaction.refundStatus === 'Pending') {
    throw new PaymentConflictError('A refund is already being processed.');
  }
  const claim = await prisma.paymentTransaction.updateMany({
    where: {
      id,
      paymentStatus: 'Successful',
      OR: [
        { refundStatus: null },
        { refundStatus: { notIn: ['Requested', 'Pending', 'Processed'] } },
      ],
    },
    data: { refundStatus: 'Requested', refundRequestedAt: new Date() },
  });
  if (claim.count === 0) throw new PaymentConflictError('A refund is already being processed.');

  const refund = await razorpayRequest<{ id: string; status: string }>(
    `/payments/${encodeURIComponent(transaction.gatewayPaymentId)}/refund`,
    {
      method: 'POST',
      body: JSON.stringify({ amount: transaction.applicationFee, receipt: transaction.receiptReference }),
    },
  );
  const refundStatus = refund.status === 'processed' ? 'Processed' : 'Pending';
  await prisma.paymentTransaction.updateMany({
    where: {
      id,
      refundStatus: { not: 'Processed' },
      OR: [{ gatewayRefundId: null }, { gatewayRefundId: refund.id }],
    },
    data: {
      gatewayRefundId: refund.id,
      refundStatus,
      ...(refundStatus === 'Processed' ? { paymentStatus: 'Refunded' } : {}),
    },
  });
  return { refundId: refund.id, status: refundStatus };
}
