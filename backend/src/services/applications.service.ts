import { Prisma } from '../generated/prisma/client.js';
import { prisma } from '../prisma/client.js';
import { notifyNewJobApplication } from './applicationEmail.service.js';
import { getAuthorizedTransaction, PaymentConflictError, PaymentNotFoundError } from './payments.service.js';
import type {
  AdminApplicationsQuery,
  SubmitJobApplicationInput,
} from '../validators/applications.validator.js';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const applicationFileSelect = {
  id: true,
  kind: true,
  originalName: true,
  mimeType: true,
  fileSize: true,
  createdAt: true,
} as const;

export class JobApplicationNotFoundError extends Error {}
export class JobApplicationFileValidationError extends Error {}

export type UploadedApplicationFile = {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
};

function safeOriginalName(value: string): string {
  const name = value.replace(/[\\/\u0000-\u001f\u007f]/g, '_').trim().slice(-120);
  return name || 'application-file';
}

function validFile(kind: 'Resume' | 'PaymentScreenshot', file: UploadedApplicationFile): boolean {
  if (!file.buffer.length || file.size > MAX_FILE_SIZE || file.size !== file.buffer.length) return false;
  if (kind === 'Resume') {
    const pdf = file.mimetype === 'application/pdf'
      && file.buffer.subarray(0, 5).toString('ascii') === '%PDF-';
    const word = file.mimetype === 'application/msword'
      && file.buffer.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]));
    const wordOpenXml = file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      && file.buffer.subarray(0, 4).toString('ascii') === 'PK\u0003\u0004';
    return pdf || word || wordOpenXml;
  }
  const jpeg = file.mimetype === 'image/jpeg'
    && file.buffer[0] === 0xff && file.buffer[1] === 0xd8 && file.buffer[2] === 0xff;
  const png = file.mimetype === 'image/png'
    && file.buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const webp = file.mimetype === 'image/webp'
    && file.buffer.subarray(0, 4).toString('ascii') === 'RIFF'
    && file.buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  return jpeg || png || webp;
}

function serializeFile(file: UploadedApplicationFile, kind: 'Resume' | 'PaymentScreenshot') {
  if (!validFile(kind, file)) {
    throw new JobApplicationFileValidationError(
      kind === 'Resume'
        ? 'Resume must be a valid PDF, DOC, or DOCX file no larger than 5 MB.'
        : 'Payment proof must be a valid JPG, PNG, or WebP image no larger than 5 MB.',
    );
  }
  return {
    kind,
    originalName: safeOriginalName(file.originalname),
    mimeType: file.mimetype,
    fileSize: file.size,
    content: new Uint8Array(file.buffer),
  };
}

async function findExistingApplication(paymentTransactionId: string) {
  return prisma.jobApplication.findUnique({
    where: { paymentTransactionId },
    select: {
      id: true,
      status: true,
      submittedAt: true,
      files: { select: applicationFileSelect },
    },
  });
}

export async function getCandidateJobApplication(paymentId: string, accessToken: string) {
  const payment = await getAuthorizedTransaction(paymentId, accessToken);
  if (payment.paymentStatus !== 'Successful') {
    throw new PaymentConflictError('Submit an application only after payment has been verified.');
  }
  return prisma.jobApplication.findUnique({
    where: { paymentTransactionId: payment.id },
    select: {
      id: true,
      status: true,
      submittedAt: true,
      education: true,
      workExperience: true,
      coverLetter: true,
      files: { select: applicationFileSelect },
    },
  });
}

export async function submitJobApplication(
  paymentId: string,
  accessToken: string,
  input: SubmitJobApplicationInput,
  resume: UploadedApplicationFile,
  paymentScreenshot: UploadedApplicationFile,
) {
  const payment = await getAuthorizedTransaction(paymentId, accessToken);
  if (payment.paymentStatus !== 'Successful') {
    throw new PaymentConflictError('Submit an application only after payment has been verified.');
  }
  const existing = await findExistingApplication(payment.id);
  if (existing) return { application: existing, alreadySubmitted: true, notifications: [] };

  const resumeFile = serializeFile(resume, 'Resume');
  const screenshotFile = serializeFile(paymentScreenshot, 'PaymentScreenshot');
  const [siteSettings, company] = await Promise.all([
    prisma.siteSettings.findUnique({
      where: { id: 'global' },
      select: { contactEmail: true },
    }),
    prisma.company.findUnique({
      where: { id: payment.companyId },
      select: { contactEmail: true },
    }),
  ]);
  let application;
  try {
    application = await prisma.jobApplication.create({
      data: {
        paymentTransactionId: payment.id,
        candidateName: payment.candidateName,
        candidateEmail: payment.candidateEmail,
        candidateMobile: payment.candidateMobile,
        education: input.education,
        workExperience: input.workExperience,
        coverLetter: input.coverLetter,
        dataSharingConsentAt: new Date(),
        files: { create: [resumeFile, screenshotFile] },
      },
      select: {
        id: true,
        status: true,
        submittedAt: true,
        files: { select: applicationFileSelect },
      },
    });
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      const racedApplication = await findExistingApplication(payment.id);
      if (racedApplication) {
        return { application: racedApplication, alreadySubmitted: true, notifications: [] };
      }
    }
    throw error;
  }

  const notifications = await notifyNewJobApplication({
    applicationId: application.id,
    candidateName: payment.candidateName,
    candidateEmail: payment.candidateEmail,
    jobTitle: payment.jobTitle,
    companyName: payment.companyName,
    siteContactEmail: siteSettings?.contactEmail ?? null,
    companyContactEmail: company?.contactEmail ?? null,
  });

  return { application, alreadySubmitted: false, notifications };
}

export async function listJobApplications(query: AdminApplicationsQuery) {
  const where: Prisma.JobApplicationWhereInput = {};
  if (query.status !== 'all') where.status = query.status;
  if (query.search) {
    where.OR = [
      { candidateName: { contains: query.search, mode: 'insensitive' } },
      { candidateEmail: { contains: query.search, mode: 'insensitive' } },
      { candidateMobile: { contains: query.search, mode: 'insensitive' } },
      {
        paymentTransaction: {
          is: { jobTitle: { contains: query.search, mode: 'insensitive' } },
        },
      },
      {
        paymentTransaction: {
          is: { companyName: { contains: query.search, mode: 'insensitive' } },
        },
      },
    ];
  }
  const [total, items] = await Promise.all([
    prisma.jobApplication.count({ where }),
    prisma.jobApplication.findMany({
      where,
      orderBy: { submittedAt: 'desc' },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      select: {
        id: true,
        candidateName: true,
        candidateEmail: true,
        candidateMobile: true,
        education: true,
        workExperience: true,
        coverLetter: true,
        status: true,
        submittedAt: true,
        paymentTransaction: {
          select: {
            jobTitle: true,
            companyName: true,
            receiptReference: true,
            paymentStatus: true,
            manualPaymentReference: true,
          },
        },
        files: { select: applicationFileSelect },
      },
    }),
  ]);
  return { items, total, totalPages: Math.ceil(total / query.pageSize) };
}

export async function updateJobApplicationStatus(
  id: string,
  status: 'Submitted' | 'UnderReview' | 'Shortlisted' | 'Rejected' | 'Hired',
) {
  const existing = await prisma.jobApplication.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new JobApplicationNotFoundError('Application not found.');
  return prisma.jobApplication.update({
    where: { id },
    data: { status },
    select: { id: true, status: true, updatedAt: true },
  });
}

export async function getJobApplicationFile(
  applicationId: string,
  kind: 'Resume' | 'PaymentScreenshot',
) {
  const file = await prisma.jobApplicationFile.findUnique({
    where: { applicationId_kind: { applicationId, kind } },
    select: { originalName: true, mimeType: true, fileSize: true, content: true },
  });
  if (!file) throw new JobApplicationNotFoundError('Application file not found.');
  return file;
}
