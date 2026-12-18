import { Prisma } from '../generated/prisma/client.js';
import { prisma } from '../prisma/client.js';
import type { CreateWalkInInput, UpdateWalkInInput } from '../validators/walkIns.validator.js';
import { recordAdminActivity } from './dashboard.service.js';

type WalkInRecord = Prisma.WalkInInterviewGetPayload<{
  include: { company: true };
}>;

export class WalkInNotFoundError extends Error {}
export class WalkInConflictError extends Error {}
export class WalkInReferenceError extends Error {}

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function dateOnly(value: Date | null): string {
  return value?.toISOString().slice(0, 10) ?? '';
}

function toWalkInResponse(walkIn: WalkInRecord) {
  return {
    id: walkIn.id,
    slug: walkIn.slug,
    title: walkIn.title,
    companyId: walkIn.companyId,
    companyName: walkIn.company.name,
    companyLogo: walkIn.company.logo,
    interviewDate: dateOnly(walkIn.interviewDate),
    interviewTime: walkIn.interviewTime,
    venue: walkIn.venue,
    city: walkIn.city,
    experienceRange: walkIn.experienceRange,
    requiredSkills: walkIn.requiredSkills,
    contactPerson: walkIn.contactPerson ?? '',
    officialNotificationUrl: walkIn.officialNotificationUrl,
    status: walkIn.status,
    salaryRange: walkIn.salaryRange ?? '',
    description: walkIn.description ?? '',
    postedDate: dateOnly(walkIn.postedDate),
    lastDateToAttend: dateOnly(walkIn.lastDateToAttend),
    category: walkIn.category ?? '',
    documentsRequired: walkIn.documentsRequired,
    interviewProcess: walkIn.interviewProcess ?? '',
  };
}

function toCompanyResponse(company: WalkInRecord['company']) {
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

async function upsertCategory(transaction: Prisma.TransactionClient, category?: string) {
  if (!category) return;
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

export async function listAdminWalkIns() {
  const walkIns = await prisma.walkInInterview.findMany({
    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    include: { company: true },
  });
  return walkIns.map(toWalkInResponse);
}

export async function createWalkIn(input: CreateWalkInInput, actorId: string) {
  try {
    return await prisma.$transaction(async (transaction) => {
      const company = await transaction.company.findUnique({
        where: { id: input.companyId },
        select: { id: true },
      });
      if (!company) throw new WalkInReferenceError('Selected company was not found.');
      await upsertCategory(transaction, input.category);

      const walkIn = await transaction.walkInInterview.create({
        data: {
          slug: input.slug,
          title: input.title,
          companyId: input.companyId,
          interviewDate: toDate(input.interviewDate),
          interviewTime: input.interviewTime,
          venue: input.venue,
          city: input.city,
          experienceRange: input.experienceRange,
          requiredSkills: input.requiredSkills,
          contactPerson: input.contactPerson || null,
          officialNotificationUrl: input.officialNotificationUrl,
          status: input.status,
          salaryRange: input.salaryRange || null,
          description: input.description || null,
          postedDate: input.postedDate ? toDate(input.postedDate) : null,
          lastDateToAttend: input.lastDateToAttend ? toDate(input.lastDateToAttend) : null,
          category: input.category || null,
          documentsRequired: input.documentsRequired,
          interviewProcess: input.interviewProcess || null,
        },
        include: { company: true },
      });
      await recordAdminActivity({
        entityType: 'walk-in',
        action: input.status === 'published' ? 'published' : 'created',
        entityId: walkIn.id,
        title: walkIn.title,
        actorId,
      }, transaction);
      return toWalkInResponse(walkIn);
    });
  } catch (error: unknown) {
    if (isPrismaCode(error, 'P2002')) {
      throw new WalkInConflictError('A walk-in interview with this slug already exists.');
    }
    throw error;
  }
}

export async function updateWalkIn(id: string, input: UpdateWalkInInput, actorId: string) {
  try {
    return await prisma.$transaction(async (transaction) => {
      const existing = await transaction.walkInInterview.findUnique({ where: { id } });
      if (!existing) throw new WalkInNotFoundError('Walk-in interview not found.');

      if (input.companyId) {
        const company = await transaction.company.findUnique({
          where: { id: input.companyId },
          select: { id: true },
        });
        if (!company) throw new WalkInReferenceError('Selected company was not found.');
      }
      if (input.category !== undefined) {
        await upsertCategory(transaction, input.category || undefined);
      }

      const walkIn = await transaction.walkInInterview.update({
        where: { id },
        data: {
          ...input,
          ...(input.interviewDate ? { interviewDate: toDate(input.interviewDate) } : {}),
          ...(input.postedDate !== undefined
            ? { postedDate: input.postedDate ? toDate(input.postedDate) : null }
            : {}),
          ...(input.lastDateToAttend !== undefined
            ? { lastDateToAttend: input.lastDateToAttend ? toDate(input.lastDateToAttend) : null }
            : {}),
          ...(input.contactPerson !== undefined ? { contactPerson: input.contactPerson || null } : {}),
          ...(input.salaryRange !== undefined ? { salaryRange: input.salaryRange || null } : {}),
          ...(input.description !== undefined ? { description: input.description || null } : {}),
          ...(input.category !== undefined ? { category: input.category || null } : {}),
          ...(input.interviewProcess !== undefined ? { interviewProcess: input.interviewProcess || null } : {}),
        },
        include: { company: true },
      });
      await recordAdminActivity({
        entityType: 'walk-in',
        action: input.status === 'published' && existing.status !== 'published'
          ? 'published'
          : 'updated',
        entityId: walkIn.id,
        title: walkIn.title,
        actorId,
      }, transaction);
      return toWalkInResponse(walkIn);
    });
  } catch (error: unknown) {
    if (isPrismaCode(error, 'P2002')) {
      throw new WalkInConflictError('A walk-in interview with this slug already exists.');
    }
    throw error;
  }
}

export async function deleteWalkIn(id: string, actorId: string): Promise<void> {
  await prisma.$transaction(async (transaction) => {
    const walkIn = await transaction.walkInInterview.findUnique({ where: { id } });
    if (!walkIn) throw new WalkInNotFoundError('Walk-in interview not found.');

    await transaction.walkInInterview.delete({ where: { id } });
    await recordAdminActivity({
      entityType: 'walk-in',
      action: 'deleted',
      entityId: walkIn.id,
      title: walkIn.title,
      actorId,
    }, transaction);
  });
}

export async function listPublicWalkIns() {
  const walkIns = await prisma.walkInInterview.findMany({
    where: { status: 'published' },
    orderBy: [{ interviewDate: 'asc' }, { id: 'asc' }],
    include: { company: true },
  });
  return walkIns.map(toWalkInResponse);
}

export async function getPublicWalkIn(slug: string) {
  const walkIn = await prisma.walkInInterview.findFirst({
    where: { slug, status: { in: ['published', 'expired'] } },
    include: { company: true },
  });
  if (!walkIn) return null;

  const related = await prisma.walkInInterview.findMany({
    where: {
      id: { not: walkIn.id },
      status: 'published',
      interviewDate: { gte: toDate(dateOnly(new Date())) },
      OR: [
        { city: walkIn.city },
        ...(walkIn.category ? [{ category: walkIn.category }] : []),
      ],
    },
    orderBy: [{ interviewDate: 'asc' }, { id: 'asc' }],
    take: 3,
    include: { company: true },
  });

  return {
    item: toWalkInResponse(walkIn),
    company: toCompanyResponse(walkIn.company),
    relatedWalkIns: related.map(toWalkInResponse),
  };
}
