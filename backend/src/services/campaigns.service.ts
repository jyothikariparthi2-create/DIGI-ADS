import { Prisma } from '../generated/prisma/client.js';
import { prisma } from '../prisma/client.js';
import type { CreateCampaignInput, UpdateCampaignInput } from '../validators/campaigns.validator.js';
import { recordAdminActivity } from './dashboard.service.js';

type CampaignRecord = Prisma.RecruitmentCampaignGetPayload<{
  include: { company: true };
}>;
type JobCampaignRecord = Prisma.JobAdvertisementGetPayload<{
  include: { company: true };
}>;

export class CampaignNotFoundError extends Error {}
export class CampaignConflictError extends Error {}
export class CampaignReferenceError extends Error {}
export class CampaignDateRangeError extends Error {}

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function dateOnly(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function toCampaignResponse(campaign: CampaignRecord, externalClickCount: number) {
  return {
    ...campaign,
    startDate: dateOnly(campaign.startDate),
    endDate: dateOnly(campaign.endDate),
    postedDate: dateOnly(campaign.postedDate),
    companyName: campaign.company.name,
    companyLogo: campaign.company.logo,
    externalClickCount,
  };
}

function toJobCampaignResponse(job: JobCampaignRecord, externalClickCount: number) {
  const startDate = dateOnly(job.postedDate);
  const endDate = dateOnly(job.applicationDeadline);
  const today = dateOnly(new Date());
  const campaignStatus = startDate > today ? 'upcoming' : endDate < today ? 'completed' : 'active';

  return {
    id: `job-${job.id}`,
    slug: `job-${job.id}`,
    title: job.title,
    companyId: job.companyId,
    companyName: job.company.name,
    companyLogo: job.company.logo,
    bannerImage: null,
    description: job.description,
    fullDescription: job.description,
    startDate,
    endDate,
    locations: [job.location],
    recruitmentMode: 'Online',
    jobRoles: [job.title],
    numberOfOpenings: null,
    experienceRange: job.experienceRange,
    eligibilityCriteria: job.qualifications,
    requiredSkills: job.requiredSkills,
    recruitmentProcess: null,
    officialApplicationUrl: job.officialApplicationUrl,
    isFeatured: job.isFeatured,
    status: 'published' as const,
    campaignStatus,
    viewCount: job.viewCount,
    externalClickCount,
    postedDate: dateOnly(job.postedDate),
    category: job.category,
  };
}

async function getClickCounts(ids: string[]) {
  if (ids.length === 0) return new Map<string, number>();
  const groups = await prisma.clickEvent.groupBy({
    by: ['entityId'],
    where: { entityType: 'campaign', entityId: { in: ids } },
    _count: { _all: true },
  });
  return new Map(groups.map((group) => [group.entityId, group._count._all]));
}

async function upsertCategory(
  transaction: Prisma.TransactionClient,
  category: string | null | undefined,
) {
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

export async function listAdminCampaigns() {
  const campaigns = await prisma.recruitmentCampaign.findMany({
    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    include: { company: true },
  });
  const clicks = await getClickCounts(campaigns.map(({ id }) => id));
  return campaigns.map((campaign) => toCampaignResponse(campaign, clicks.get(campaign.id) ?? 0));
}

export async function createCampaign(input: CreateCampaignInput, actorId: string) {
  try {
    return await prisma.$transaction(async (transaction) => {
      const company = await transaction.company.findUnique({
        where: { id: input.companyId },
        select: { id: true },
      });
      if (!company) throw new CampaignReferenceError('Selected company was not found.');
      await upsertCategory(transaction, input.category);

      const campaign = await transaction.recruitmentCampaign.create({
        data: {
          ...input,
          bannerImage: input.bannerImage || null,
          fullDescription: input.fullDescription || null,
          recruitmentProcess: input.recruitmentProcess || null,
          officialApplicationUrl: input.officialApplicationUrl || null,
          category: input.category || null,
          startDate: toDate(input.startDate),
          endDate: toDate(input.endDate),
          postedDate: toDate(input.postedDate),
        },
        include: { company: true },
      });
      await recordAdminActivity({
        entityType: 'campaign',
        action: input.status === 'published' ? 'published' : 'created',
        entityId: campaign.id,
        title: campaign.title,
        actorId,
      }, transaction);
      return toCampaignResponse(campaign, 0);
    });
  } catch (error: unknown) {
    if (isPrismaCode(error, 'P2002')) {
      throw new CampaignConflictError('A campaign with this slug already exists.');
    }
    throw error;
  }
}

export async function updateCampaign(
  id: string,
  input: UpdateCampaignInput,
  actorId: string,
) {
  try {
    return await prisma.$transaction(async (transaction) => {
      const existing = await transaction.recruitmentCampaign.findUnique({ where: { id } });
      if (!existing) throw new CampaignNotFoundError('Campaign not found.');
      const startDate = input.startDate ? toDate(input.startDate) : existing.startDate;
      const endDate = input.endDate ? toDate(input.endDate) : existing.endDate;
      if (endDate < startDate) {
        throw new CampaignDateRangeError('End date cannot be before the start date.');
      }

      if (input.companyId) {
        const company = await transaction.company.findUnique({
          where: { id: input.companyId },
          select: { id: true },
        });
        if (!company) throw new CampaignReferenceError('Selected company was not found.');
      }
      if (input.category !== undefined) {
        await upsertCategory(transaction, input.category || null);
      }

      const campaign = await transaction.recruitmentCampaign.update({
        where: { id },
        data: {
          ...input,
          ...(input.bannerImage !== undefined ? { bannerImage: input.bannerImage || null } : {}),
          ...(input.fullDescription !== undefined ? { fullDescription: input.fullDescription || null } : {}),
          ...(input.recruitmentProcess !== undefined ? { recruitmentProcess: input.recruitmentProcess || null } : {}),
          ...(input.officialApplicationUrl !== undefined
            ? { officialApplicationUrl: input.officialApplicationUrl || null }
            : {}),
          ...(input.category !== undefined ? { category: input.category || null } : {}),
          ...(input.startDate ? { startDate } : {}),
          ...(input.endDate ? { endDate } : {}),
          ...(input.postedDate ? { postedDate: toDate(input.postedDate) } : {}),
        },
        include: { company: true },
      });
      await recordAdminActivity({
        entityType: 'campaign',
        action: input.status === 'published' && existing.status !== 'published'
          ? 'published'
          : 'updated',
        entityId: campaign.id,
        title: campaign.title,
        actorId,
      }, transaction);
      const externalClickCount = await transaction.clickEvent.count({
        where: { entityType: 'campaign', entityId: campaign.id },
      });
      return toCampaignResponse(campaign, externalClickCount);
    });
  } catch (error: unknown) {
    if (isPrismaCode(error, 'P2002')) {
      throw new CampaignConflictError('A campaign with this slug already exists.');
    }
    throw error;
  }
}

export async function deleteCampaign(id: string, actorId: string): Promise<void> {
  await prisma.$transaction(async (transaction) => {
    const campaign = await transaction.recruitmentCampaign.findUnique({ where: { id } });
    if (!campaign) throw new CampaignNotFoundError('Campaign not found.');
    await transaction.recruitmentCampaign.delete({ where: { id } });
    await recordAdminActivity({
      entityType: 'campaign',
      action: 'deleted',
      entityId: campaign.id,
      title: campaign.title,
      actorId,
    }, transaction);
  });
}

export async function listPublicCampaigns() {
  const [campaigns, jobs] = await Promise.all([
    prisma.recruitmentCampaign.findMany({
      where: { status: 'published' },
      orderBy: [{ postedDate: 'desc' }, { id: 'asc' }],
      include: { company: true },
    }),
    prisma.jobAdvertisement.findMany({
      where: { status: 'published' },
      orderBy: [{ postedDate: 'desc' }, { id: 'asc' }],
      include: { company: true },
    }),
  ]);
  const clicks = await getClickCounts([
    ...campaigns.map(({ id }) => id),
    ...jobs.map(({ id }) => `job-${id}`),
  ]);
  return [
    ...campaigns.map((campaign) => toCampaignResponse(campaign, clicks.get(campaign.id) ?? 0)),
    ...jobs.map((job) => toJobCampaignResponse(job, clicks.get(`job-${job.id}`) ?? 0)),
  ].sort((a, b) => b.postedDate.localeCompare(a.postedDate) || a.id.localeCompare(b.id));
}

export async function getPublicCampaign(slug: string) {
  const manualCampaign = await prisma.recruitmentCampaign.findFirst({
    where: { slug, status: 'published' },
    include: { company: true },
  });
  let item: ReturnType<typeof toCampaignResponse> | ReturnType<typeof toJobCampaignResponse>;
  let company: {
    id: string;
    slug: string;
    name: string;
    logo: string;
    industry: string;
    website: string;
    description: string;
    isVerified: boolean;
  };

  if (manualCampaign) {
    const clicks = await getClickCounts([manualCampaign.id]);
    item = toCampaignResponse(manualCampaign, clicks.get(manualCampaign.id) ?? 0);
    company = {
      id: manualCampaign.company.id,
      slug: manualCampaign.company.slug,
      name: manualCampaign.company.name,
      logo: manualCampaign.company.logo,
      industry: manualCampaign.company.industry,
      website: manualCampaign.company.website,
      description: manualCampaign.company.description,
      isVerified: manualCampaign.company.isVerified,
    };
  } else if (slug.startsWith('job-')) {
    const jobId = slug.slice('job-'.length);
    const job = await prisma.jobAdvertisement.findFirst({
      where: { id: jobId, status: 'published' },
      include: { company: true },
    });
    if (!job) return null;
    const clicks = await getClickCounts([slug]);
    item = toJobCampaignResponse(job, clicks.get(slug) ?? 0);
    company = {
      id: job.company.id,
      slug: job.company.slug,
      name: job.company.name,
      logo: job.company.logo,
      industry: job.company.industry,
      website: job.company.website,
      description: job.company.description,
      isVerified: job.company.isVerified,
    };
  } else {
    return null;
  }

  const allCampaigns = await listPublicCampaigns();
  const relatedItems = allCampaigns
    .filter((other) => other.id !== item.id
      && (other.companyId === item.companyId || Boolean(item.category && other.category === item.category)))
    .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured))
    .slice(0, 3);

  return { item, company, relatedItems };
}
