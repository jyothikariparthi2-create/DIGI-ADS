import { Prisma } from '../generated/prisma/client.js';
import { prisma } from '../prisma/client.js';
import type {
  CreateInternshipInput,
  UpdateInternshipInput,
} from '../validators/internships.validator.js';
import { recordAdminActivity } from './dashboard.service.js';

type InternshipRecord = Prisma.InternshipGetPayload<{
  include: { company: true };
}>;

export class InternshipNotFoundError extends Error {}
export class InternshipConflictError extends Error {}
export class InternshipReferenceError extends Error {}
export class InternshipDateRangeError extends Error {}

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function dateOnly(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function toInternshipResponse(internship: InternshipRecord, externalApplyClickCount = 0) {
  return {
    id: internship.id,
    slug: internship.slug,
    title: internship.title,
    companyId: internship.companyId,
    companyName: internship.company.name,
    companyLogo: internship.company.logo,
    stipend: internship.stipend,
    duration: internship.duration,
    location: internship.location,
    workMode: internship.workMode,
    category: internship.category,
    requiredSkills: internship.requiredSkills,
    postedDate: dateOnly(internship.postedDate),
    applicationDeadline: dateOnly(internship.applicationDeadline),
    officialApplicationUrl: internship.officialApplicationUrl,
    status: internship.status,
    externalApplyClickCount,
  };
}

function toCompanyResponse(company: InternshipRecord['company']) {
  return {
    id: company.id,
    slug: company.slug,
    name: company.name,
    logo: company.logo,
    industry: company.industry,
    website: company.website,
    headquarters: company.headquarters,
    size: company.size,
    foundedYear: company.foundedYear,
    description: company.description,
    isVerified: company.isVerified,
  };
}

async function getClickCounts(internshipIds: string[]): Promise<Map<string, number>> {
  if (internshipIds.length === 0) return new Map();
  const groups = await prisma.clickEvent.groupBy({
    by: ['entityId'],
    where: { entityType: 'internship', entityId: { in: internshipIds } },
    _count: { _all: true },
  });
  return new Map(groups.map((group) => [group.entityId, group._count._all]));
}

async function upsertCategory(transaction: Prisma.TransactionClient, category: string) {
  await transaction.jobCategory.upsert({
    where: { name: category },
    create: { name: category },
    update: {},
  });
}

function isPrismaCode(error: unknown, code: string): boolean {
  return typeof error === 'object'
    && error !== null
    && 'code' in error
    && error.code === code;
}

export async function listAdminInternships() {
  const internships = await prisma.internship.findMany({
    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    include: { company: true },
  });
  const clicks = await getClickCounts(internships.map(({ id }) => id));
  return internships.map((internship) =>
    toInternshipResponse(internship, clicks.get(internship.id) ?? 0)
  );
}

export async function createInternship(input: CreateInternshipInput, actorId: string) {
  try {
    return await prisma.$transaction(async (transaction) => {
      const company = await transaction.company.findUnique({
        where: { id: input.companyId },
        select: { id: true },
      });
      if (!company) throw new InternshipReferenceError('Selected company was not found.');
      await upsertCategory(transaction, input.category);

      const internship = await transaction.internship.create({
        data: {
          ...input,
          postedDate: toDate(input.postedDate),
          applicationDeadline: toDate(input.applicationDeadline),
        },
        include: { company: true },
      });
      await recordAdminActivity({
        entityType: 'internship',
        action: input.status === 'published' ? 'published' : 'created',
        entityId: internship.id,
        title: internship.title,
        actorId,
      }, transaction);
      return toInternshipResponse(internship);
    });
  } catch (error: unknown) {
    if (isPrismaCode(error, 'P2002')) {
      throw new InternshipConflictError('An internship with this slug already exists.');
    }
    throw error;
  }
}

export async function updateInternship(
  id: string,
  input: UpdateInternshipInput,
  actorId: string,
) {
  try {
    return await prisma.$transaction(async (transaction) => {
      const existing = await transaction.internship.findUnique({ where: { id } });
      if (!existing) throw new InternshipNotFoundError('Internship not found.');

      const postedDate = input.postedDate ? toDate(input.postedDate) : existing.postedDate;
      const applicationDeadline = input.applicationDeadline
        ? toDate(input.applicationDeadline)
        : existing.applicationDeadline;
      if (applicationDeadline < postedDate) {
        throw new InternshipDateRangeError('Application deadline cannot be before the posted date.');
      }

      if (input.companyId) {
        const company = await transaction.company.findUnique({
          where: { id: input.companyId },
          select: { id: true },
        });
        if (!company) throw new InternshipReferenceError('Selected company was not found.');
      }
      if (input.category) {
        await upsertCategory(transaction, input.category);
      }

      const internship = await transaction.internship.update({
        where: { id },
        data: {
          ...input,
          ...(input.postedDate ? { postedDate } : {}),
          ...(input.applicationDeadline ? { applicationDeadline } : {}),
        },
        include: { company: true },
      });
      await recordAdminActivity({
        entityType: 'internship',
        action: input.status === 'published' && existing.status !== 'published'
          ? 'published'
          : 'updated',
        entityId: internship.id,
        title: internship.title,
        actorId,
      }, transaction);
      return toInternshipResponse(internship);
    });
  } catch (error: unknown) {
    if (isPrismaCode(error, 'P2002')) {
      throw new InternshipConflictError('An internship with this slug already exists.');
    }
    throw error;
  }
}

export async function deleteInternship(id: string, actorId: string): Promise<void> {
  await prisma.$transaction(async (transaction) => {
    const internship = await transaction.internship.findUnique({ where: { id } });
    if (!internship) throw new InternshipNotFoundError('Internship not found.');

    await transaction.internship.delete({ where: { id } });
    await recordAdminActivity({
      entityType: 'internship',
      action: 'deleted',
      entityId: internship.id,
      title: internship.title,
      actorId,
    }, transaction);
  });
}

export async function listPublicInternships() {
  const internships = await prisma.internship.findMany({
    where: { status: 'published' },
    orderBy: [{ postedDate: 'desc' }, { id: 'asc' }],
    include: { company: true },
  });
  const clicks = await getClickCounts(internships.map(({ id }) => id));
  return internships.map((internship) =>
    toInternshipResponse(internship, clicks.get(internship.id) ?? 0)
  );
}

export async function getPublicInternship(slug: string) {
  const internship = await prisma.internship.findFirst({
    where: { slug, status: { in: ['published', 'expired'] } },
    include: { company: true },
  });
  if (!internship) return null;

  const similar = await prisma.internship.findMany({
    where: {
      id: { not: internship.id },
      status: 'published',
      OR: [
        { category: internship.category },
        { companyId: internship.companyId },
      ],
    },
    orderBy: [{ postedDate: 'desc' }, { id: 'asc' }],
    take: 3,
    include: { company: true },
  });
  const clicks = await getClickCounts([internship.id, ...similar.map(({ id }) => id)]);

  return {
    item: toInternshipResponse(internship, clicks.get(internship.id) ?? 0),
    company: toCompanyResponse(internship.company),
    similarInternships: similar.map((item) =>
      toInternshipResponse(item, clicks.get(item.id) ?? 0)
    ),
  };
}
