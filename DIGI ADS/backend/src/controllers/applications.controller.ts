import type { RequestHandler } from 'express';
import {
  getCandidateJobApplication,
  getJobApplicationFile,
  JobApplicationFileValidationError,
  JobApplicationNotFoundError,
  listJobApplications,
  submitJobApplication,
  updateJobApplicationStatus,
} from '../services/applications.service.js';
import {
  getAuthorizedTransaction,
  PaymentConflictError,
  PaymentNotFoundError,
} from '../services/payments.service.js';
import {
  adminApplicationsQuerySchema,
  applicationFileParamsSchema,
  applicationStatusSchema,
  submitJobApplicationSchema,
} from '../validators/applications.validator.js';
import { paymentIdParamsSchema } from '../validators/payments.validator.js';

function bearerToken(req: Parameters<RequestHandler>[0]): string | null {
  const match = req.header('authorization')?.match(/^Bearer\s+([A-Za-z0-9_-]{40,100})$/);
  return match?.[1] ?? null;
}

function handleApplicationError(
  error: unknown,
  res: Parameters<RequestHandler>[1],
  next: Parameters<RequestHandler>[2],
) {
  if (error instanceof PaymentNotFoundError || error instanceof JobApplicationNotFoundError) {
    res.status(404).json({ error: error.message });
  } else if (error instanceof PaymentConflictError) {
    res.status(409).json({ error: error.message });
  } else if (error instanceof JobApplicationFileValidationError) {
    res.status(400).json({ error: error.message });
  } else {
    next(error);
  }
}

export const requireVerifiedPaymentForApplication: RequestHandler = async (req, res, next) => {
  const params = paymentIdParamsSchema.safeParse(req.params);
  const token = bearerToken(req);
  if (!params.success || !token) {
    res.status(401).json({ error: 'A valid payment session is required.' });
    return;
  }
  try {
    const payment = await getAuthorizedTransaction(params.data.id, token);
    if (payment.paymentStatus !== 'Successful') {
      res.status(409).json({ error: 'Application submission is available only after verified payment.' });
      return;
    }
    next();
  } catch (error: unknown) {
    handleApplicationError(error, res, next);
  }
};

export const candidateJobApplicationController: RequestHandler = async (req, res, next) => {
  const params = paymentIdParamsSchema.safeParse(req.params);
  const token = bearerToken(req);
  if (!params.success || !token) {
    res.status(400).json({ error: 'Invalid application lookup request.' });
    return;
  }
  try {
    res.status(200).json({
      application: await getCandidateJobApplication(params.data.id, token),
    });
  } catch (error: unknown) {
    handleApplicationError(error, res, next);
  }
};

export const submitJobApplicationController: RequestHandler = async (req, res, next) => {
  const params = paymentIdParamsSchema.safeParse(req.params);
  const input = submitJobApplicationSchema.safeParse(req.body);
  const token = bearerToken(req);
  const uploaded = req.files;
  const files = uploaded && !Array.isArray(uploaded) ? uploaded : {};
  const resume = files.resume?.[0];
  const paymentScreenshot = files.paymentScreenshot?.[0];
  if (!params.success || !input.success || !token || !resume || !paymentScreenshot) {
    res.status(400).json({
      error: 'Complete the application fields and attach both a resume and payment screenshot.',
      ...(input.success ? {} : { details: input.error.issues }),
    });
    return;
  }
  try {
    const result = await submitJobApplication(
      params.data.id,
      token,
      input.data,
      resume,
      paymentScreenshot,
    );
    res.status(result.alreadySubmitted ? 200 : 201).json(result);
  } catch (error: unknown) {
    handleApplicationError(error, res, next);
  }
};

export const adminJobApplicationsController: RequestHandler = async (req, res, next) => {
  const query = adminApplicationsQuerySchema.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: 'Invalid application filters.', details: query.error.issues });
    return;
  }
  try {
    res.status(200).json(await listJobApplications(query.data));
  } catch (error: unknown) {
    next(error);
  }
};

export const adminUpdateJobApplicationStatusController: RequestHandler = async (req, res, next) => {
  const params = paymentIdParamsSchema.safeParse(req.params);
  const input = applicationStatusSchema.safeParse(req.body);
  if (!params.success || !input.success) {
    res.status(400).json({ error: 'Invalid application status update.' });
    return;
  }
  try {
    res.status(200).json({
      application: await updateJobApplicationStatus(params.data.id, input.data.status),
    });
  } catch (error: unknown) {
    handleApplicationError(error, res, next);
  }
};

export const adminJobApplicationFileController: RequestHandler = async (req, res, next) => {
  const params = applicationFileParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid application file request.' });
    return;
  }
  try {
    const file = await getJobApplicationFile(params.data.id, params.data.kind);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.type(file.mimeType);
    res.attachment(file.originalName);
    res.status(200).send(Buffer.from(file.content));
  } catch (error: unknown) {
    handleApplicationError(error, res, next);
  }
};
