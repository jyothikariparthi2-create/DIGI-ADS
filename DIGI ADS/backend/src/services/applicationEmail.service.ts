import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env.js';

export type ApplicationNotificationRecipient = 'site_admin' | 'company';
export type ApplicationNotificationStatus = 'sent' | 'not_configured' | 'missing_recipient' | 'failed';

export interface ApplicationNotificationResult {
  recipient: ApplicationNotificationRecipient;
  status: ApplicationNotificationStatus;
}

interface ApplicationNotificationInput {
  applicationId: string;
  candidateName: string;
  candidateEmail: string;
  jobTitle: string;
  companyName: string;
  siteContactEmail: string | null;
  companyContactEmail: string | null;
}

export async function notifyNewJobApplication(
  input: ApplicationNotificationInput,
): Promise<ApplicationNotificationResult[]> {
  const targets = [
    { recipient: 'site_admin' as const, email: input.siteContactEmail },
    { recipient: 'company' as const, email: input.companyContactEmail },
  ];
  const smtpConfigured = Boolean(
    env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASSWORD && env.SMTP_FROM,
  );
  let transporter: Transporter | null = null;
  if (smtpConfigured) {
    try {
      transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
      });
    } catch (error: unknown) {
      console.error('Unable to configure the application email sender.', {
        error: error instanceof Error ? error.message : 'Unknown SMTP configuration error.',
      });
      return targets.map(({ recipient, email }) => ({
        recipient,
        status: email ? 'failed' : 'missing_recipient',
      }));
    }
  }

  if (!transporter) {
    console.warn('Application email notifications are not configured; applications remain available in the admin dashboard.');
  }

  return Promise.all(targets.map(async ({ recipient, email }) => {
    if (!email) return { recipient, status: 'missing_recipient' as const };
    if (!transporter) return { recipient, status: 'not_configured' as const };

    const text = recipient === 'site_admin'
      ? [
        'A job application was submitted.',
        `Application ID: ${input.applicationId}`,
        `Job: ${input.jobTitle} at ${input.companyName}`,
        `Candidate: ${input.candidateName} (${input.candidateEmail})`,
        'Review the application in the Digital Ads admin dashboard.',
      ].join('\n')
      : [
        'A candidate submitted an application for your job listing.',
        `Job: ${input.jobTitle}`,
        `Candidate: ${input.candidateName} (${input.candidateEmail})`,
        `Application reference: ${input.applicationId}`,
        'Digital Ads administrators can provide the full application for your review.',
      ].join('\n');

    try {
      await transporter.sendMail({
        from: env.SMTP_FROM,
        to: email,
        subject: `New application: ${input.jobTitle}`,
        text,
      });
      return { recipient, status: 'sent' as const };
    } catch (error: unknown) {
      console.error('Unable to send a job application notification.', {
        recipient,
        error: error instanceof Error ? error.message : 'Unknown SMTP error.',
      });
      return { recipient, status: 'failed' as const };
    }
  }));
}
