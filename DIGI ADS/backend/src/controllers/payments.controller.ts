import type { RequestHandler } from 'express';
import { env } from '../config/env.js';
import {
  createPaymentOrder,
  getPaidJobApplicationDetails,
  getPaymentConfiguration,
  getPaymentStatus,
  getSecurePaymentHistory,
  getSecureReceipt,
  initiateRefund,
  listAdminPayments,
  markPaymentCancelled,
  PaymentConflictError,
  PaymentConfigurationError,
  PaymentGatewayError,
  PaymentNotFoundError,
  PaymentValidationError,
  processPaymentWebhook,
  reviewPhonePePayment,
  submitPhonePePaymentReference,
  trackEmployerRedirect,
  verifyPayment,
} from '../services/payments.service.js';
import {
  adminPaymentsQuerySchema,
  createPaymentOrderSchema,
  paymentHistorySchema,
  paymentIdParamsSchema,
  phonePePaymentReferenceSchema,
  reviewPhonePePaymentSchema,
  verifyPaymentSchema,
} from '../validators/payments.validator.js';

function bearerToken(req: Parameters<RequestHandler>[0]): string | null {
  const match = req.header('authorization')?.match(/^Bearer\s+([A-Za-z0-9_-]{40,100})$/);
  return match?.[1] ?? null;
}

function handlePaymentError(error: unknown, res: Parameters<RequestHandler>[1], next: Parameters<RequestHandler>[2]) {
  if (error instanceof PaymentNotFoundError) {
    res.status(404).json({ error: error.message });
  } else if (error instanceof PaymentConflictError) {
    res.status(409).json({ error: error.message });
  } else if (error instanceof PaymentConfigurationError) {
    res.status(503).json({ error: error.message });
  } else if (error instanceof PaymentGatewayError) {
    res.status(502).json({ error: error.message });
  } else if (error instanceof PaymentValidationError) {
    res.status(400).json({ error: error.message });
  } else {
    next(error);
  }
}

export const paymentConfigurationController: RequestHandler = async (_req, res, next) => {
  try {
    res.status(200).json(await getPaymentConfiguration());
  } catch (error: unknown) {
    next(error);
  }
};

export const createPaymentOrderController: RequestHandler = async (req, res, next) => {
  const parsed = createPaymentOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid payment details.', details: parsed.error.issues });
    return;
  }
  try {
    res.status(201).json(await createPaymentOrder(parsed.data));
  } catch (error: unknown) {
    handlePaymentError(error, res, next);
  }
};

export const verifyPaymentController: RequestHandler = async (req, res, next) => {
  const params = paymentIdParamsSchema.safeParse(req.params);
  const input = verifyPaymentSchema.safeParse(req.body);
  const token = bearerToken(req);
  if (!params.success || !input.success || !token) {
    res.status(400).json({ error: 'Invalid payment verification request.' });
    return;
  }
  try {
    res.status(200).json({ transaction: await verifyPayment(params.data.id, token, input.data) });
  } catch (error: unknown) {
    handlePaymentError(error, res, next);
  }
};

export const getPaymentStatusController: RequestHandler = async (req, res, next) => {
  const params = paymentIdParamsSchema.safeParse(req.params);
  const token = bearerToken(req);
  if (!params.success || !token) {
    res.status(400).json({ error: 'Invalid payment lookup request.' });
    return;
  }
  try {
    res.status(200).json({ transaction: await getPaymentStatus(params.data.id, token) });
  } catch (error: unknown) {
    handlePaymentError(error, res, next);
  }
};

export const paidJobApplicationDetailsController: RequestHandler = async (req, res, next) => {
  const params = paymentIdParamsSchema.safeParse(req.params);
  const token = bearerToken(req);
  if (!params.success || !token) {
    res.status(400).json({ error: 'Invalid paid job details request.' });
    return;
  }
  try {
    res.status(200).json({
      job: await getPaidJobApplicationDetails(params.data.id, token),
    });
  } catch (error: unknown) {
    handlePaymentError(error, res, next);
  }
};

export const submitPhonePePaymentReferenceController: RequestHandler = async (req, res, next) => {
  const params = paymentIdParamsSchema.safeParse(req.params);
  const input = phonePePaymentReferenceSchema.safeParse(req.body);
  const token = bearerToken(req);
  if (!params.success || !input.success || !token) {
    res.status(400).json({ error: 'Invalid manual payment reference submission.' });
    return;
  }
  try {
    const transaction = await submitPhonePePaymentReference(params.data.id, token, input.data.reference);
    res.status(200).json({ transaction });
  } catch (error: unknown) {
    handlePaymentError(error, res, next);
  }
};

export const cancelPaymentController: RequestHandler = async (req, res, next) => {
  const params = paymentIdParamsSchema.safeParse(req.params);
  const token = bearerToken(req);
  if (!params.success || !token) {
    res.status(400).json({ error: 'Invalid payment cancellation request.' });
    return;
  }
  try {
    res.status(200).json({ transaction: await markPaymentCancelled(params.data.id, token) });
  } catch (error: unknown) {
    handlePaymentError(error, res, next);
  }
};

export const employerRedirectController: RequestHandler = async (req, res, next) => {
  const params = paymentIdParamsSchema.safeParse(req.params);
  const token = bearerToken(req);
  if (!params.success || !token) {
    res.status(400).json({ error: 'Invalid employer redirect request.' });
    return;
  }
  try {
    res.status(200).json(await trackEmployerRedirect(params.data.id, token));
  } catch (error: unknown) {
    handlePaymentError(error, res, next);
  }
};

export const securePaymentHistoryController: RequestHandler = async (req, res) => {
  const parsed = paymentHistorySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid payment history request.' });
    return;
  }
  res.status(200).json({ items: await getSecurePaymentHistory(parsed.data.accessTokens) });
};

export const secureReceiptController: RequestHandler = async (req, res, next) => {
  const params = paymentIdParamsSchema.safeParse(req.params);
  const token = bearerToken(req);
  if (!params.success || !token) {
    res.status(400).json({ error: 'Invalid receipt request.' });
    return;
  }
  try {
    res.status(200).json({ receipt: await getSecureReceipt(params.data.id, token) });
  } catch (error: unknown) {
    handlePaymentError(error, res, next);
  }
};

export const paymentWebhookController: RequestHandler = async (req, res, next) => {
  try {
    const rawBody = (req as typeof req & { rawBody?: Buffer }).rawBody;
    if (!rawBody) {
      res.status(400).json({ error: 'Webhook payload is unavailable for signature verification.' });
      return;
    }
    await processPaymentWebhook(rawBody, req.header('x-razorpay-signature'), req.body);
    res.status(200).json({ received: true });
  } catch (error: unknown) {
    handlePaymentError(error, res, next);
  }
};

export const adminPaymentsController: RequestHandler = async (req, res, next) => {
  const parsed = adminPaymentsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid payment filters.', details: parsed.error.issues });
    return;
  }
  try {
    res.status(200).json(await listAdminPayments(parsed.data));
  } catch (error: unknown) {
    next(error);
  }
};

export const adminReviewPhonePePaymentController: RequestHandler = async (req, res, next) => {
  const params = paymentIdParamsSchema.safeParse(req.params);
  const input = reviewPhonePePaymentSchema.safeParse(req.body);
  if (!params.success || !input.success) {
    res.status(400).json({ error: 'Invalid manual payment review request.' });
    return;
  }
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (req.adminUser.role !== 'super_admin') {
    res.status(403).json({ error: 'Only a super administrator can review manual payments.' });
    return;
  }
  try {
    const transaction = await reviewPhonePePayment(
      params.data.id,
      input.data.action,
      req.adminUser.id,
      input.data.note,
    );
    res.status(200).json({ transaction });
  } catch (error: unknown) {
    handlePaymentError(error, res, next);
  }
};

export const adminRefundController: RequestHandler = async (req, res, next) => {
  const params = paymentIdParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid payment identifier.' });
    return;
  }
  if (req.adminUser?.role !== 'super_admin') {
    res.status(403).json({ error: 'Only a super administrator can initiate refunds.' });
    return;
  }
  if (!env.PAYMENTS_LIVE_ENABLED) {
    res.status(503).json({ error: 'Live payment operations are not enabled.' });
    return;
  }
  try {
    res.status(200).json(await initiateRefund(params.data.id));
  } catch (error: unknown) {
    handlePaymentError(error, res, next);
  }
};
