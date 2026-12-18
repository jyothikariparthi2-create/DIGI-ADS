import { prisma } from '../prisma/client.js';
import { env } from '../config/env.js';

export type ViewableEntityType = 'job' | 'campaign' | 'advertisement';
export type ClickableEntityType = 'job' | 'internship' | 'walk-in' | 'drive' | 'campaign' | 'advertisement' | 'promo-ad' | 'job-posting';

export async function recordViewEvent(
  entityType: ViewableEntityType,
  entityId: string,
): Promise<boolean> {
  return prisma.$transaction(async (transaction) => {
    let updatedCount = 0;
    if (entityType === 'job') {
      const result = await transaction.jobAdvertisement.updateMany({
        where: { id: entityId, status: 'published' },
        data: { viewCount: { increment: 1 } },
      });
      updatedCount = result.count;
    } else if (entityType === 'campaign') {
      const result = await transaction.recruitmentCampaign.updateMany({
        where: { id: entityId, status: 'published' },
        data: { viewCount: { increment: 1 } },
      });
      updatedCount = result.count;
      if (updatedCount === 0 && entityId.startsWith('job-')) {
        const jobResult = await transaction.jobAdvertisement.updateMany({
          where: { id: entityId.slice('job-'.length), status: 'published' },
          data: { viewCount: { increment: 1 } },
        });
        updatedCount = jobResult.count;
      }
    } else {
      const result = await transaction.promotionalAdvertisement.updateMany({
        where: { id: entityId, status: 'published' },
        data: { viewCount: { increment: 1 } },
      });
      updatedCount = result.count;
    }

    if (updatedCount === 0) return false;

    await transaction.viewEvent.create({ data: { entityType, entityId } });
    return true;
  });
}

export async function recordClickEvent(
  entityType: ClickableEntityType,
  entityId: string,
): Promise<boolean> {
  let targetUrl: string | null = null;

  switch (entityType) {
    case 'job': {
      const job = await prisma.jobAdvertisement.findFirst({
        where: { id: entityId, status: 'published' },
        select: { officialApplicationUrl: true },
      });
      targetUrl = job?.officialApplicationUrl ?? null;
      break;
    }
    case 'internship': {
      const internship = await prisma.internship.findFirst({
        where: { id: entityId, status: 'published' },
        select: { officialApplicationUrl: true },
      });
      targetUrl = internship?.officialApplicationUrl ?? null;
      break;
    }
    case 'walk-in': {
      const walkIn = await prisma.walkInInterview.findFirst({
        where: { id: entityId, status: 'published' },
        select: { officialNotificationUrl: true },
      });
      targetUrl = walkIn?.officialNotificationUrl ?? null;
      break;
    }
    case 'drive': {
      const drive = await prisma.recruitmentDrive.findFirst({
        where: { id: entityId, status: 'published' },
        select: { officialRegistrationUrl: true },
      });
      targetUrl = drive?.officialRegistrationUrl ?? null;
      break;
    }
    case 'campaign': {
      const campaign = await prisma.recruitmentCampaign.findFirst({
        where: { id: entityId, status: 'published' },
        select: { officialApplicationUrl: true },
      });
      if (campaign) {
        targetUrl = campaign.officialApplicationUrl;
      } else if (entityId.startsWith('job-')) {
        const job = await prisma.jobAdvertisement.findFirst({
          where: { id: entityId.slice('job-'.length), status: 'published' },
          select: { officialApplicationUrl: true },
        });
        targetUrl = job?.officialApplicationUrl ?? null;
      }
      break;
    }
    case 'advertisement': {
      const advertisement = await prisma.promotionalAdvertisement.findFirst({
        where: { id: entityId, status: 'published' },
        select: { externalUrl: true },
      });
      targetUrl = advertisement?.externalUrl ?? null;
      break;
    }
    case 'promo-ad': {
      const advertisement = await prisma.promotionalAd.findFirst({
        where: { id: entityId, isActive: true },
        select: { targetUrl: true },
      });
      targetUrl = advertisement?.targetUrl ?? null;
      break;
    }
    case 'job-posting': {
      if (entityId === 'homepage' || entityId === 'site-header') {
        targetUrl = env.JOB_POSTING_GOOGLE_FORM_URL;
      }
      break;
    }
  }

  if (!targetUrl) return false;

  await prisma.clickEvent.create({
    data: { entityType, entityId, targetUrl },
  });
  return true;
}
