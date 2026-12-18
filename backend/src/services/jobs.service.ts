import { Prisma } from '../generated/prisma/client.js';
import { prisma } from '../prisma/client.js';
import { recordAdminActivity } from './dashboard.service.js';
import type { CreateJobInput, ListAdminJobsQuery, UpdateJobInput } from '../validators/jobs.validator.js';

type JobRecord = Prisma.JobAdvertisementGetPayload<{
  include: { company: true };
}>;

export class JobNotFoundError extends Error {}
export class JobConflictError extends Error {}
export class JobReferenceError extends Error {}
export class JobValidationError extends Error {}

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function dateOnly(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function toJobResponse(job: JobRecord, externalApplyClickCount = 0) {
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
    postedDate: dateOnly(job.postedDate),
    applicationDeadline: dateOnly(job.applicationDeadline),
    officialApplicationUrl: job.officialApplicationUrl,
    isFeatured: job.isFeatured,
    status: job.status,
    viewCount: job.viewCount,
    externalApplyClickCount,
  };
}

async function getClickCounts(jobIds: string[]): Promise<Map<string, number>> {
  if (jobIds.length === 0) return new Map();

  const groups = await prisma.clickEvent.groupBy({
    by: ['entityId'],
    where: { entityType: 'job', entityId: { in: jobIds } },
    _count: { _all: true },
  });
  return new Map(groups.map((group) => [group.entityId, group._count._all]));
}

export async function listAdminJobs(query: ListAdminJobsQuery) {
  const where: Prisma.JobAdvertisementWhereInput = {};
  if (query.status !== 'all') where.status = query.status;
  if (query.category) where.category = query.category;
  if (query.featured) where.isFeatured = query.featured === 'featured';
  if (query.search) {
    where.OR = [
      { title: { contains: query.search, mode: 'insensitive' } },
      { location: { contains: query.search, mode: 'insensitive' } },
      { company: { is: { name: { contains: query.search, mode: 'insensitive' } } } },
    ];
  }

  const [total, records, totalAll, published, draft, featured] = await Promise.all([
    prisma.jobAdvertisement.count({ where }),
    prisma.jobAdvertisement.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: { company: true },
    }),
    prisma.jobAdvertisement.count(),
    prisma.jobAdvertisement.count({ where: { status: 'published' } }),
    prisma.jobAdvertisement.count({ where: { status: 'draft' } }),
    prisma.jobAdvertisement.count({ where: { isFeatured: true } }),
  ]);
  const clicks = await getClickCounts(records.map(({ id }) => id));

  return {
    items: records.map((job) => toJobResponse(job, clicks.get(job.id) ?? 0)),
    total,
    totalPages: Math.ceil(total / query.pageSize),
    summary: { total: totalAll, published, draft, featured },
  };
}

export async function getAdminJob(id: string) {
  const job = await prisma.jobAdvertisement.findUnique({
    where: { id },
    include: { company: true },
  });
  if (!job) throw new JobNotFoundError('Job not found.');

  const clicks = await getClickCounts([job.id]);
  return toJobResponse(job, clicks.get(job.id) ?? 0);
}

export async function createAdminJob(input: CreateJobInput, actorId: string) {
  try {
    return await prisma.$transaction(async (transaction) => {
      const company = await transaction.company.findUnique({
        where: { id: input.companyId },
        select: { id: true },
      });
      if (!company) throw new JobReferenceError('Selected company was not found.');

      await transaction.jobCategory.upsert({
        where: { name: input.category },
        create: { name: input.category },
        update: {},
      });

      const job = await transaction.jobAdvertisement.create({
        data: {
          ...input,
          postedDate: toDate(input.postedDate),
          applicationDeadline: toDate(input.applicationDeadline),
        },
        include: { company: true },
      });

      await recordAdminActivity({
        entityType: 'job',
        action: 'created',
        entityId: job.id,
        title: job.title,
        actorId,
      }, transaction);

      return toJobResponse(job);
    });
  } catch (error: unknown) {
    if (isPrismaCode(error, 'P2002')) {
      throw new JobConflictError('A job with this slug already exists.');
    }
    throw error;
  }
}

export async function updateAdminJob(id: string, input: UpdateJobInput, actorId: string) {
  try {
    return await prisma.$transaction(async (transaction) => {
      const existing = await transaction.jobAdvertisement.findUnique({ where: { id } });
      if (!existing) throw new JobNotFoundError('Job not found.');

      const postedDate = input.postedDate ? toDate(input.postedDate) : existing.postedDate;
      const applicationDeadline = input.applicationDeadline
        ? toDate(input.applicationDeadline)
        : existing.applicationDeadline;
      if (applicationDeadline < postedDate) {
        throw new JobValidationError('Application deadline cannot be before the posted date.');
      }

      if (input.companyId) {
        const company = await transaction.company.findUnique({
          where: { id: input.companyId },
          select: { id: true },
        });
        if (!company) throw new JobReferenceError('Selected company was not found.');
      }
      if (input.category) {
        await transaction.jobCategory.upsert({
          where: { name: input.category },
          create: { name: input.category },
          update: {},
        });
      }

      const job = await transaction.jobAdvertisement.update({
        where: { id },
        data: {
          ...input,
          ...(input.postedDate ? { postedDate } : {}),
          ...(input.applicationDeadline ? { applicationDeadline } : {}),
        },
        include: { company: true },
      });

      await recordAdminActivity({
        entityType: 'job',
        action: input.status === 'published' && existing.status !== 'published'
          ? 'published'
          : 'updated',
        entityId: job.id,
        title: job.title,
        actorId,
      }, transaction);

      return toJobResponse(job);
    });
  } catch (error: unknown) {
    if (isPrismaCode(error, 'P2002')) {
      throw new JobConflictError('A job with this slug already exists.');
    }
    throw error;
  }
}

export async function deleteAdminJob(id: string, actorId: string): Promise<void> {
  await prisma.$transaction(async (transaction) => {
    const job = await transaction.jobAdvertisement.findUnique({ where: { id } });
    if (!job) throw new JobNotFoundError('Job not found.');

    await transaction.jobAdvertisement.delete({ where: { id } });
    await recordAdminActivity({
      entityType: 'job',
      action: 'deleted',
      entityId: job.id,
      title: job.title,
      actorId,
    }, transaction);
  });
}

export async function listPublicJobs() {
  const jobs = await prisma.jobAdvertisement.findMany({
    where: { status: 'published' },
    orderBy: [{ isFeatured: 'desc' }, { postedDate: 'desc' }, { id: 'asc' }],
    include: { company: true },
  });
  const clicks = await getClickCounts(jobs.map(({ id }) => id));
  return jobs.map((job) => toJobResponse(job, clicks.get(job.id) ?? 0));
}

export async function listPublicCompanyJobs(companyId: string) {
  const jobs = await prisma.jobAdvertisement.findMany({
    where: { companyId, status: 'published' },
    orderBy: [{ postedDate: 'desc' }, { id: 'asc' }],
    include: { company: true },
  });
  const clicks = await getClickCounts(jobs.map(({ id }) => id));
  return jobs.map((job) => toJobResponse(job, clicks.get(job.id) ?? 0));
}

export async function getPublicJob(slug: string) {
  const job = await prisma.jobAdvertisement.findFirst({
    where: { slug, status: { in: ['published', 'expired'] } },
    include: { company: true },
  });
  if (!job) return null;

  const related = await prisma.jobAdvertisement.findMany({
    where: {
      companyId: job.companyId,
      id: { not: job.id },
      status: 'published',
    },
    orderBy: [{ postedDate: 'desc' }, { id: 'asc' }],
    include: { company: true },
  });
  const clicks = await getClickCounts([job.id, ...related.map(({ id }) => id)]);

  return {
    item: toJobResponse(job, clicks.get(job.id) ?? 0),
    company: {
      id: job.company.id,
      name: job.company.name,
      slug: job.company.slug,
      logo: job.company.logo,
      industry: job.company.industry,
      website: job.company.website,
      headquarters: job.company.headquarters,
      size: job.company.size,
      foundedYear: job.company.foundedYear,
      description: job.company.description,
      isVerified: job.company.isVerified,
    },
    relatedJobs: related.map((relatedJob) =>
      toJobResponse(relatedJob, clicks.get(relatedJob.id) ?? 0)
    ),
  };
}

function isPrismaCode(error: unknown, code: string): boolean {
  return typeof error === 'object'
    && error !== null
    && 'code' in error
    && error.code === code;
}
