import { prisma } from '../prisma/client.js';
import type {
  CreatePromotionInput,
  CreatePromotionalAdInput,
  UpdatePromotionInput,
  UpdatePromotionalAdInput,
} from '../validators/advertisements.validator.js';
import { recordAdminActivity } from './dashboard.service.js';

export class AdvertisementNotFoundError extends Error {}
export class AdvertisementConflictError extends Error {}
export class AdvertisementDateRangeError extends Error {}

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function dateOnly(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function isPrismaCode(error: unknown, code: string): boolean {
  return typeof error === 'object'
    && error !== null
    && 'code' in error
    && error.code === code;
}

async function clickCounts(entityType: 'advertisement' | 'promo-ad', ids: string[]) {
  if (ids.length === 0) return new Map<string, number>();
  const groups = await prisma.clickEvent.groupBy({
    by: ['entityId'],
    where: { entityType, entityId: { in: ids } },
    _count: { _all: true },
  });
  return new Map(groups.map((group) => [group.entityId, group._count._all]));
}

function toPlacementResponse<T extends { id: string }>(record: T, clickCount: number) {
  return { ...record, clickCount };
}

function toPromotionResponse<T extends {
  id: string;
  startDate: Date;
  expiryDate: Date;
  postedDate: Date;
}>(record: T, clickCount: number) {
  return {
    ...record,
    startDate: dateOnly(record.startDate),
    expiryDate: dateOnly(record.expiryDate),
    postedDate: dateOnly(record.postedDate),
    clickCount,
  };
}

export async function listAdminPlacements() {
  const records = await prisma.promotionalAd.findMany({ orderBy: { createdAt: 'desc' } });
  const counts = await clickCounts('promo-ad', records.map(({ id }) => id));
  return records.map((record) => toPlacementResponse(record, counts.get(record.id) ?? 0));
}

export async function listPublicPlacements() {
  const records = await prisma.promotionalAd.findMany({
    where: { isActive: true },
    orderBy: [{ placement: 'asc' }, { createdAt: 'desc' }],
  });
  const counts = await clickCounts('promo-ad', records.map(({ id }) => id));
  return records.map((record) => toPlacementResponse(record, counts.get(record.id) ?? 0));
}

export async function createPlacement(input: CreatePromotionalAdInput, actorId: string) {
  return prisma.$transaction(async (transaction) => {
    const record = await transaction.promotionalAd.create({ data: input });
    await recordAdminActivity({
      entityType: 'advertisement',
      action: 'created',
      entityId: record.id,
      title: record.title,
      actorId,
    }, transaction);
    return toPlacementResponse(record, 0);
  });
}

export async function updatePlacement(
  id: string,
  input: UpdatePromotionalAdInput,
  actorId: string,
) {
  return prisma.$transaction(async (transaction) => {
    const existing = await transaction.promotionalAd.findUnique({ where: { id } });
    if (!existing) throw new AdvertisementNotFoundError('Advertisement not found.');
    const record = await transaction.promotionalAd.update({ where: { id }, data: input });
    await recordAdminActivity({
      entityType: 'advertisement',
      action: 'updated',
      entityId: record.id,
      title: record.title,
      actorId,
    }, transaction);
    const counts = await transaction.clickEvent.count({
      where: { entityType: 'promo-ad', entityId: id },
    });
    return toPlacementResponse(record, counts);
  });
}

export async function deletePlacement(id: string, actorId: string) {
  await prisma.$transaction(async (transaction) => {
    const existing = await transaction.promotionalAd.findUnique({ where: { id } });
    if (!existing) throw new AdvertisementNotFoundError('Advertisement not found.');
    await transaction.promotionalAd.delete({ where: { id } });
    await recordAdminActivity({
      entityType: 'advertisement',
      action: 'deleted',
      entityId: id,
      title: existing.title,
      actorId,
    }, transaction);
  });
}

export async function listAdminPromotions() {
  const records = await prisma.promotionalAdvertisement.findMany({
    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
  });
  const counts = await clickCounts('advertisement', records.map(({ id }) => id));
  return records.map((record) => toPromotionResponse(record, counts.get(record.id) ?? 0));
}

export async function listPublicPromotions() {
  const today = toDate(new Date().toISOString().slice(0, 10));
  const records = await prisma.promotionalAdvertisement.findMany({
    where: { status: 'published', expiryDate: { gte: today } },
    orderBy: [{ postedDate: 'desc' }, { id: 'asc' }],
  });
  const counts = await clickCounts('advertisement', records.map(({ id }) => id));
  return records.map((record) => toPromotionResponse(record, counts.get(record.id) ?? 0));
}

export async function createPromotion(input: CreatePromotionInput, actorId: string) {
  try {
    return await prisma.$transaction(async (transaction) => {
      const record = await transaction.promotionalAdvertisement.create({
        data: {
          ...input,
          thumbnailImage: input.thumbnailImage || null,
          fullDescription: input.fullDescription || null,
          externalUrl: input.externalUrl || null,
          startDate: toDate(input.startDate),
          expiryDate: toDate(input.expiryDate),
          postedDate: toDate(input.postedDate),
        },
      });
      await recordAdminActivity({
        entityType: 'advertisement',
        action: input.status === 'published' ? 'published' : 'created',
        entityId: record.id,
        title: record.title,
        actorId,
      }, transaction);
      return toPromotionResponse(record, 0);
    });
  } catch (error: unknown) {
    if (isPrismaCode(error, 'P2002')) {
      throw new AdvertisementConflictError('A promotion with this slug already exists.');
    }
    throw error;
  }
}

export async function updatePromotion(
  id: string,
  input: UpdatePromotionInput,
  actorId: string,
) {
  try {
    return await prisma.$transaction(async (transaction) => {
      const existing = await transaction.promotionalAdvertisement.findUnique({ where: { id } });
      if (!existing) throw new AdvertisementNotFoundError('Promotion not found.');
      const startDate = input.startDate ? toDate(input.startDate) : existing.startDate;
      const expiryDate = input.expiryDate ? toDate(input.expiryDate) : existing.expiryDate;
      if (expiryDate < startDate) {
        throw new AdvertisementDateRangeError('Expiry date cannot be before the start date.');
      }

      const record = await transaction.promotionalAdvertisement.update({
        where: { id },
        data: {
          ...input,
          ...(input.thumbnailImage !== undefined
            ? { thumbnailImage: input.thumbnailImage || null }
            : {}),
          ...(input.fullDescription !== undefined
            ? { fullDescription: input.fullDescription || null }
            : {}),
          ...(input.externalUrl !== undefined
            ? { externalUrl: input.externalUrl || null }
            : {}),
          ...(input.startDate ? { startDate } : {}),
          ...(input.expiryDate ? { expiryDate } : {}),
          ...(input.postedDate ? { postedDate: toDate(input.postedDate) } : {}),
        },
      });
      await recordAdminActivity({
        entityType: 'advertisement',
        action: input.status === 'published' && existing.status !== 'published'
          ? 'published'
          : 'updated',
        entityId: record.id,
        title: record.title,
        actorId,
      }, transaction);
      const count = await transaction.clickEvent.count({
        where: { entityType: 'advertisement', entityId: id },
      });
      return toPromotionResponse(record, count);
    });
  } catch (error: unknown) {
    if (isPrismaCode(error, 'P2002')) {
      throw new AdvertisementConflictError('A promotion with this slug already exists.');
    }
    throw error;
  }
}

export async function deletePromotion(id: string, actorId: string) {
  await prisma.$transaction(async (transaction) => {
    const existing = await transaction.promotionalAdvertisement.findUnique({ where: { id } });
    if (!existing) throw new AdvertisementNotFoundError('Promotion not found.');
    await transaction.promotionalAdvertisement.delete({ where: { id } });
    await recordAdminActivity({
      entityType: 'advertisement',
      action: 'deleted',
      entityId: id,
      title: existing.title,
      actorId,
    }, transaction);
  });
}

export async function getPublicPromotion(slug: string) {
  const record = await prisma.promotionalAdvertisement.findFirst({
    where: { slug, status: 'published' },
  });
  if (!record) return null;
  const [clicks, relatedRecords] = await Promise.all([
    clickCounts('advertisement', [record.id]),
    prisma.promotionalAdvertisement.findMany({
      where: {
        id: { not: record.id },
        category: record.category,
        status: 'published',
        expiryDate: { gte: toDate(new Date().toISOString().slice(0, 10)) },
      },
      orderBy: [{ isFeatured: 'desc' }, { postedDate: 'desc' }],
      take: 3,
    }),
  ]);
  const relatedCounts = await clickCounts('advertisement', relatedRecords.map(({ id }) => id));
  return {
    item: toPromotionResponse(record, clicks.get(record.id) ?? 0),
    relatedItems: relatedRecords.map((item) => toPromotionResponse(item, relatedCounts.get(item.id) ?? 0)),
  };
}
