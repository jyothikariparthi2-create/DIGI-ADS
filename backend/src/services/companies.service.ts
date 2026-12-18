import { prisma } from '../prisma/client.js';
import type { CreateCompanyInput, UpdateCompanyInput } from '../validators/companies.validator.js';
import { listPublicCompanyJobs } from './jobs.service.js';
import { recordAdminActivity } from './dashboard.service.js';

export class CompanyNotFoundError extends Error {}
export class CompanyConflictError extends Error {}
export class CompanyInUseError extends Error {}

function companySlug(name: string): string {
  const slug = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return slug || `company-${Date.now()}`;
}

function defaultLogo(name: string): string {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=4f46e5&color=fff&size=128`;
}

async function getActiveJobCounts(companyIds: string[]): Promise<Map<string, number>> {
  if (companyIds.length === 0) return new Map();
  const counts = await prisma.jobAdvertisement.groupBy({
    by: ['companyId'],
    where: {
      companyId: { in: companyIds },
      status: 'published',
    },
    _count: { _all: true },
  });
  return new Map(counts.map((item) => [item.companyId, item._count._all]));
}

function toCompanyResponse<T extends { id: string }>(company: T, activeJobsCount: number) {
  return { ...company, activeJobsCount };
}

export async function listAdminCompanies() {
  const companies = await prisma.company.findMany({ orderBy: { name: 'asc' } });
  const counts = await getActiveJobCounts(companies.map(({ id }) => id));
  return companies.map((company) => toCompanyResponse(company, counts.get(company.id) ?? 0));
}

export async function listCompanies() {
  const companies = await prisma.company.findMany({
    orderBy: { name: 'asc' },
    select: {
      id: true,
      slug: true,
      name: true,
      logo: true,
      industry: true,
      website: true,
      headquarters: true,
      size: true,
      foundedYear: true,
      description: true,
      isVerified: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  const counts = await getActiveJobCounts(companies.map(({ id }) => id));
  return companies.map((company) => toCompanyResponse(company, counts.get(company.id) ?? 0));
}

export async function getAdminCompanyOptions() {
  return prisma.company.findMany({
    orderBy: { name: 'asc' },
    select: { id: true, name: true, logo: true },
  });
}

export async function createCompany(input: CreateCompanyInput, actorId: string) {
  try {
    return await prisma.$transaction(async (transaction) => {
      const company = await transaction.company.create({
        data: {
          ...input,
          slug: companySlug(input.name),
          logo: input.logo || defaultLogo(input.name),
          size: input.size || 'Not specified',
        },
      });

      await recordAdminActivity({
        entityType: 'company',
        action: 'created',
        entityId: company.id,
        title: company.name,
        actorId,
      }, transaction);

      return toCompanyResponse(company, 0);
    });
  } catch (error: unknown) {
    if (isPrismaCode(error, 'P2002')) {
      throw new CompanyConflictError('A company with this name or slug already exists.');
    }
    throw error;
  }
}

export async function updateCompany(id: string, input: UpdateCompanyInput, actorId: string) {
  try {
    return await prisma.$transaction(async (transaction) => {
      const existing = await transaction.company.findUnique({ where: { id } });
      if (!existing) throw new CompanyNotFoundError('Company not found.');

      const company = await transaction.company.update({
        where: { id },
        data: input,
      });

      await recordAdminActivity({
        entityType: 'company',
        action: 'updated',
        entityId: company.id,
        title: company.name,
        actorId,
      }, transaction);

      const counts = await transaction.jobAdvertisement.count({
        where: { companyId: company.id, status: 'published' },
      });
      return toCompanyResponse(company, counts);
    });
  } catch (error: unknown) {
    if (isPrismaCode(error, 'P2002')) {
      throw new CompanyConflictError('A company with this name or slug already exists.');
    }
    throw error;
  }
}

export async function deleteCompany(id: string, actorId: string): Promise<void> {
  try {
    await prisma.$transaction(async (transaction) => {
      const company = await transaction.company.findUnique({ where: { id } });
      if (!company) throw new CompanyNotFoundError('Company not found.');

      const [jobs, internships, walkIns, campaigns, drives] = await Promise.all([
        transaction.jobAdvertisement.count({ where: { companyId: id } }),
        transaction.internship.count({ where: { companyId: id } }),
        transaction.walkInInterview.count({ where: { companyId: id } }),
        transaction.recruitmentCampaign.count({ where: { companyId: id } }),
        transaction.recruitmentDrive.count({ where: { companyId: id } }),
      ]);
      if (jobs + internships + walkIns + campaigns + drives > 0) {
        throw new CompanyInUseError('This company has associated listings and cannot be deleted.');
      }

      await transaction.company.delete({ where: { id } });
      await recordAdminActivity({
        entityType: 'company',
        action: 'deleted',
        entityId: company.id,
        title: company.name,
        actorId,
      }, transaction);
    });
  } catch (error: unknown) {
    if (isPrismaCode(error, 'P2003')) {
      throw new CompanyInUseError('This company has associated listings and cannot be deleted.');
    }
    throw error;
  }
}

export async function getPublicCompany(slug: string) {
  const company = await prisma.company.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      name: true,
      logo: true,
      industry: true,
      website: true,
      headquarters: true,
      size: true,
      foundedYear: true,
      description: true,
      isVerified: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  if (!company) return null;

  const jobs = await listPublicCompanyJobs(company.id);
  return {
    item: toCompanyResponse(company, jobs.length),
    jobs,
  };
}

function isPrismaCode(error: unknown, code: string): boolean {
  return typeof error === 'object'
    && error !== null
    && 'code' in error
    && error.code === code;
}
