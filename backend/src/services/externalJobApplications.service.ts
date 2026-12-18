import { createHash } from 'node:crypto';
import { env } from '../config/env.js';
import { prisma } from '../prisma/client.js';

export class ExternalApplicationConfigurationError extends Error {}
export class ExternalApplicationNotFoundError extends Error {}
export class ExternalApplicationConflictError extends Error {}

function hashTrackingToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function requireFormConfiguration(): { formUrl: string; entryId: string } {
  if (!env.GOOGLE_FORM_TRACKING_ENTRY_ID || !env.GOOGLE_FORM_WEBHOOK_SECRET) {
    throw new ExternalApplicationConfigurationError(
      'Google Form tracking is not configured. Add the tracking field and webhook settings.',
    );
  }
  return {
    formUrl: env.GOOGLE_FORM_URL,
    entryId: env.GOOGLE_FORM_TRACKING_ENTRY_ID,
  };
}

function createPrefilledFormUrl(formUrl: string, entryId: string, token: string): string {
  const url = new URL(formUrl);
  url.searchParams.set('usp', 'pp_url');
  url.searchParams.set(`entry.${entryId}`, token);
  return url.toString();
}

export async function beginExternalJobApplication(jobSlug: string, trackingToken: string) {
  const { formUrl, entryId } = requireFormConfiguration();
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const job = await prisma.jobAdvertisement.findFirst({
    where: {
      slug: jobSlug,
      status: 'published',
      applicationDeadline: { gte: today },
    },
    select: { id: true },
  });
  if (!job) throw new ExternalApplicationNotFoundError('This job is unavailable or its deadline has passed.');

  const trackingTokenHash = hashTrackingToken(trackingToken);
  const application = await prisma.externalJobApplication.upsert({
    where: { trackingTokenHash },
    create: { jobId: job.id, trackingTokenHash },
    update: {},
  });
  if (application.jobId !== job.id) {
    throw new ExternalApplicationConflictError('This application tracking session belongs to another job.');
  }

  return {
    status: application.submittedAt ? 'Applied' as const : 'Pending' as const,
    formUrl: createPrefilledFormUrl(formUrl, entryId, trackingToken),
  };
}

export async function getExternalJobApplicationStatus(trackingToken: string) {
  const application = await prisma.externalJobApplication.findUnique({
    where: { trackingTokenHash: hashTrackingToken(trackingToken) },
    select: { submittedAt: true },
  });
  return application?.submittedAt ? 'Applied' as const : application ? 'Pending' as const : 'NotStarted' as const;
}

export async function recordExternalJobApplicationSubmission(trackingToken: string) {
  const trackingTokenHash = hashTrackingToken(trackingToken);
  const result = await prisma.externalJobApplication.updateMany({
    where: { trackingTokenHash, submittedAt: null },
    data: { submittedAt: new Date() },
  });
  if (result.count > 0) return { accepted: true };

  const application = await prisma.externalJobApplication.findUnique({
    where: { trackingTokenHash },
    select: { id: true },
  });
  if (!application) {
    throw new ExternalApplicationNotFoundError('Application tracking session was not found.');
  }
  return { accepted: true };
}
