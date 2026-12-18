import { Prisma } from '../generated/prisma/client.js';
import { prisma } from '../prisma/client.js';
import type {
  AdminActivityAction,
  AdminDashboardData,
  DashboardEntityType,
  WeeklyAnalyticsItem,
} from '../types/dashboard.js';
import { adminActivityActions, dashboardEntityTypes } from '../types/dashboard.js';

const millisecondsPerDay = 24 * 60 * 60 * 1000;

function getActivityEntityType(value: string): DashboardEntityType {
  const entityType = dashboardEntityTypes.find((type) => type === value);
  if (!entityType) throw new Error(`Unsupported dashboard activity entity type: ${value}`);
  return entityType;
}

function getActivityAction(value: string): AdminActivityAction {
  const action = adminActivityActions.find((item) => item === value);
  if (!action) throw new Error(`Unsupported dashboard activity action: ${value}`);
  return action;
}

function startOfUtcDay(date: Date): Date {
  const result = new Date(date);
  result.setUTCHours(0, 0, 0, 0);
  return result;
}

async function getWeeklyAnalytics(start: Date, end: Date): Promise<WeeklyAnalyticsItem[]> {
  const [viewCounts, clickCounts] = await Promise.all([
    prisma.$queryRaw<Array<{ day: Date; entityType: string; count: bigint }>>`
      SELECT date_trunc('day', "timestamp") AS day, "entityType", COUNT(*) AS count
      FROM "ViewEvent"
      WHERE "timestamp" >= ${start} AND "timestamp" < ${end}
      GROUP BY date_trunc('day', "timestamp"), "entityType"
    `,
    prisma.$queryRaw<Array<{ day: Date; count: bigint }>>`
      SELECT date_trunc('day', "timestamp") AS day, COUNT(*) AS count
      FROM "ClickEvent"
      WHERE "entityType" = 'job'
        AND "timestamp" >= ${start} AND "timestamp" < ${end}
      GROUP BY date_trunc('day', "timestamp")
    `,
  ]);

  const entries = new Map<string, WeeklyAnalyticsItem>();
  for (let offset = 0; offset < 7; offset += 1) {
    const date = new Date(start.getTime() + offset * millisecondsPerDay);
    const key = date.toISOString().slice(0, 10);
    entries.set(key, {
      date: key,
      name: new Intl.DateTimeFormat('en-US', {
        weekday: 'short',
        timeZone: 'UTC',
      }).format(date),
      jobViews: 0,
      applyClicks: 0,
      campaigns: 0,
    });
  }

  for (const row of viewCounts) {
    const entry = entries.get(new Date(row.day).toISOString().slice(0, 10));
    if (!entry) continue;
    if (row.entityType === 'job') entry.jobViews = Number(row.count);
    if (row.entityType === 'campaign') entry.campaigns = Number(row.count);
  }

  for (const row of clickCounts) {
    const entry = entries.get(new Date(row.day).toISOString().slice(0, 10));
    if (entry) entry.applyClicks = Number(row.count);
  }

  return [...entries.values()];
}

export async function getAdminDashboard(): Promise<AdminDashboardData> {
  const today = startOfUtcDay(new Date());
  const tomorrow = new Date(today.getTime() + millisecondsPerDay);
  const sevenDaysAgo = new Date(today.getTime() - 6 * millisecondsPerDay);

  const [
    jobTotal,
    publishedJobs,
    draftJobs,
    expiredJobs,
    jobViews,
    jobClicks,
    companyTotal,
    verifiedCompanies,
    activeJobs,
    internshipTotal,
    activeInternships,
    internshipClicks,
    walkInTotal,
    upcomingWalkIns,
    campaignTotal,
    activeCampaigns,
    featuredCampaigns,
    campaignClicks,
    advertisementTotal,
    activeAdvertisements,
    featuredAdvertisements,
    advertisementViews,
    weeklyAnalytics,
    activities,
    recentJobs,
  ] = await Promise.all([
    prisma.jobAdvertisement.count(),
    prisma.jobAdvertisement.count({ where: { status: 'published' } }),
    prisma.jobAdvertisement.count({ where: { status: 'draft' } }),
    prisma.jobAdvertisement.count({
      where: {
        OR: [
          { status: 'expired' },
          { applicationDeadline: { lt: today } },
        ],
      },
    }),
    prisma.jobAdvertisement.aggregate({ _sum: { viewCount: true } }),
    prisma.clickEvent.count({ where: { entityType: 'job' } }),
    prisma.company.count(),
    prisma.company.count({ where: { isVerified: true } }),
    prisma.jobAdvertisement.count({
      where: {
        status: 'published',
        applicationDeadline: { gte: today },
      },
    }),
    prisma.internship.count(),
    prisma.internship.count({
      where: {
        status: 'published',
        applicationDeadline: { gte: today },
      },
    }),
    prisma.clickEvent.count({ where: { entityType: 'internship' } }),
    prisma.walkInInterview.count(),
    prisma.walkInInterview.count({
      where: {
        status: 'published',
        interviewDate: { gte: today },
      },
    }),
    prisma.recruitmentCampaign.count(),
    prisma.recruitmentCampaign.count({
      where: {
        status: 'published',
        startDate: { lte: today },
        endDate: { gte: today },
      },
    }),
    prisma.recruitmentCampaign.count({ where: { isFeatured: true } }),
    prisma.clickEvent.count({ where: { entityType: 'campaign' } }),
    prisma.promotionalAdvertisement.count(),
    prisma.promotionalAdvertisement.count({
      where: {
        status: 'published',
        expiryDate: { gte: today },
      },
    }),
    prisma.promotionalAdvertisement.count({ where: { isFeatured: true } }),
    prisma.promotionalAdvertisement.aggregate({ _sum: { viewCount: true } }),
    getWeeklyAnalytics(sevenDaysAgo, tomorrow),
    prisma.adminActivity.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        entityType: true,
        action: true,
        title: true,
        createdAt: true,
        actor: { select: { name: true } },
      },
    }),
    prisma.jobAdvertisement.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        title: true,
        location: true,
        status: true,
        company: { select: { name: true } },
      },
    }),
  ]);

  const stats = {
    jobs: {
      total: jobTotal,
      published: publishedJobs,
      draft: draftJobs,
      expired: expiredJobs,
      totalViews: jobViews._sum.viewCount ?? 0,
      totalClicks: jobClicks,
    },
    companies: {
      total: companyTotal,
      verified: verifiedCompanies,
      activeJobsCount: activeJobs,
    },
    internships: {
      total: internshipTotal,
      active: activeInternships,
      totalClicks: internshipClicks,
    },
    walkIns: {
      total: walkInTotal,
      upcoming: upcomingWalkIns,
    },
    campaigns: {
      total: campaignTotal,
      active: activeCampaigns,
      featured: featuredCampaigns,
      totalClicks: campaignClicks,
    },
    advertisements: {
      total: advertisementTotal,
      active: activeAdvertisements,
      featured: featuredAdvertisements,
      totalViews: advertisementViews._sum.viewCount ?? 0,
    },
  };

  return {
    stats,
    weeklyAnalytics,
    recentActivities: activities.map((activity) => ({
      id: activity.id,
      type: getActivityEntityType(activity.entityType),
      action: getActivityAction(activity.action),
      title: activity.title,
      timestamp: activity.createdAt.toISOString(),
      user: activity.actor?.name ?? 'System',
    })),
    recentJobs: recentJobs.map((job) => ({
      id: job.id,
      title: job.title,
      companyName: job.company.name,
      location: job.location,
      status: job.status,
    })),
  };
}

export async function recordAdminActivity(input: {
  entityType: DashboardEntityType;
  action: AdminActivityAction;
  entityId?: string;
  title: string;
  actorId: string;
}, database: Pick<Prisma.TransactionClient, 'adminActivity'> = prisma): Promise<void> {
  await database.adminActivity.create({
    data: {
      entityType: input.entityType,
      action: input.action,
      entityId: input.entityId,
      title: input.title,
      actorId: input.actorId,
    },
  });
}
