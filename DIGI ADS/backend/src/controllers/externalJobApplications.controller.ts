import { timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { env } from '../config/env.js';
import {
  beginExternalJobApplication,
  ExternalApplicationConfigurationError,
  ExternalApplicationConflictError,
  ExternalApplicationNotFoundError,
  getExternalJobApplicationStatus,
  recordExternalJobApplicationSubmission,
} from '../services/externalJobApplications.service.js';
import {
  beginExternalJobApplicationSchema,
  externalJobApplicationStatusSchema,
  externalJobApplicationWebhookSchema,
} from '../validators/externalJobApplications.validator.js';

function trackingTokenFromHeader(req: Parameters<RequestHandler>[0]): string | null {
  const match = req.header('authorization')?.match(/^Bearer\s+([0-9a-f-]{36})$/i);
  return match?.[1] ?? null;
}

function sendExternalApplicationError(
  error: unknown,
  res: Parameters<RequestHandler>[1],
  next: Parameters<RequestHandler>[2],
): void {
  if (error instanceof ExternalApplicationConfigurationError) {
    res.status(503).json({ error: error.message });
  } else if (error instanceof ExternalApplicationNotFoundError) {
    res.status(404).json({ error: error.message });
  } else if (error instanceof ExternalApplicationConflictError) {
    res.status(409).json({ error: error.message });
  } else {
    next(error);
  }
}

function matchesWebhookSecret(supplied: string | undefined): boolean {
  const expected = env.GOOGLE_FORM_WEBHOOK_SECRET;
  if (!expected || !supplied) return false;
  const suppliedBytes = Buffer.from(supplied);
  const expectedBytes = Buffer.from(expected);
  return suppliedBytes.length === expectedBytes.length
    && timingSafeEqual(suppliedBytes, expectedBytes);
}

export const beginExternalJobApplicationController: RequestHandler = async (req, res, next) => {
  const input = beginExternalJobApplicationSchema.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ error: 'Invalid application request.', details: input.error.issues });
    return;
  }
  try {
    res.status(200).json(await beginExternalJobApplication(input.data.jobSlug, input.data.trackingToken));
  } catch (error: unknown) {
    sendExternalApplicationError(error, res, next);
  }
};

export const externalJobApplicationStatusController: RequestHandler = async (req, res, next) => {
  const input = externalJobApplicationStatusSchema.safeParse({
    trackingToken: trackingTokenFromHeader(req),
  });
  if (!input.success) {
    res.status(401).json({ error: 'A valid application tracking session is required.' });
    return;
  }
  try {
    res.status(200).json({
      status: await getExternalJobApplicationStatus(input.data.trackingToken),
    });
  } catch (error: unknown) {
    next(error);
  }
};

export const externalJobApplicationWebhookController: RequestHandler = async (req, res, next) => {
  if (!env.GOOGLE_FORM_WEBHOOK_SECRET) {
    res.status(503).json({ error: 'Google Form webhook is not configured.' });
    return;
  }
  const authorization = req.header('authorization')?.match(/^Bearer\s+(.+)$/);
  if (!matchesWebhookSecret(authorization?.[1])) {
    res.status(401).json({ error: 'Webhook authorization failed.' });
    return;
  }
  const input = externalJobApplicationWebhookSchema.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ error: 'Invalid Google Form submission notification.' });
    return;
  }
  try {
    res.status(200).json(
      await recordExternalJobApplicationSubmission(input.data.trackingToken),
    );
  } catch (error: unknown) {
    sendExternalApplicationError(error, res, next);
  }
};
