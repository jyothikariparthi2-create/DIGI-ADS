import { Prisma } from '../generated/prisma/client.js';
import { prisma } from '../prisma/client.js';
import type { CreateDriveInput, UpdateDriveInput } from '../validators/drives.validator.js';
import { recordAdminActivity } from './dashboard.service.js';

type DriveRecord = Prisma.RecruitmentDriveGetPayload<{
  include: { company: true };
}>;

export class DriveNotFoundError extends Error {}
export class DriveConflictError extends Error {}
export class DriveReferenceError extends Error {}

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function dateOnly(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function toDriveResponse(drive: DriveRecord) {
  return {
    id: drive.id,
    slug: drive.slug,
    title: drive.title,
    companyId: drive.companyId,
    companyName: drive.company.name,
    companyLogo: drive.company.logo,
    bannerImage: drive.bannerImage ?? '',
    driveDate: dateOnly(drive.driveDate),
    locations: drive.locations,
    eligibleBatches: drive.eligibleBatches,
    rolesCount: drive.rolesCount,
    description: drive.description,
    officialRegistrationUrl: drive.officialRegistrationUrl,
    status: drive.status,
  };
}

function isPrismaCode(error: unknown, code: string): boolean {
  return typeof error === 'object'
    && error !== null
    && 'code' in error
    && error.code === code;
}

export async function listAdminDrives() {
  const drives = await prisma.recruitmentDrive.findMany({
    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    include: { company: true },
  });
  return drives.map(toDriveResponse);
}

export async function createDrive(input: CreateDriveInput, actorId: string) {
  try {
    return await prisma.$transaction(async (transaction) => {
      const company = await transaction.company.findUnique({
        where: { id: input.companyId },
        select: { id: true },
      });
      if (!company) throw new DriveReferenceError('Selected company was not found.');

      const drive = await transaction.recruitmentDrive.create({
        data: {
          ...input,
          bannerImage: input.bannerImage || null,
          driveDate: toDate(input.driveDate),
        },
        include: { company: true },
      });
      await recordAdminActivity({
        entityType: 'drive',
        action: input.status === 'published' ? 'published' : 'created',
        entityId: drive.id,
        title: drive.title,
        actorId,
      }, transaction);
      return toDriveResponse(drive);
    });
  } catch (error: unknown) {
    if (isPrismaCode(error, 'P2002')) {
      throw new DriveConflictError('A recruitment drive with this slug already exists.');
    }
    throw error;
  }
}

export async function updateDrive(id: string, input: UpdateDriveInput, actorId: string) {
  try {
    return await prisma.$transaction(async (transaction) => {
      const existing = await transaction.recruitmentDrive.findUnique({ where: { id } });
      if (!existing) throw new DriveNotFoundError('Recruitment drive not found.');

      if (input.companyId) {
        const company = await transaction.company.findUnique({
          where: { id: input.companyId },
          select: { id: true },
        });
        if (!company) throw new DriveReferenceError('Selected company was not found.');
      }

      const drive = await transaction.recruitmentDrive.update({
        where: { id },
        data: {
          ...input,
          ...(input.driveDate ? { driveDate: toDate(input.driveDate) } : {}),
          ...(input.bannerImage !== undefined
            ? { bannerImage: input.bannerImage || null }
            : {}),
        },
        include: { company: true },
      });
      await recordAdminActivity({
        entityType: 'drive',
        action: input.status === 'published' && existing.status !== 'published'
          ? 'published'
          : 'updated',
        entityId: drive.id,
        title: drive.title,
        actorId,
      }, transaction);
      return toDriveResponse(drive);
    });
  } catch (error: unknown) {
    if (isPrismaCode(error, 'P2002')) {
      throw new DriveConflictError('A recruitment drive with this slug already exists.');
    }
    throw error;
  }
}

export async function deleteDrive(id: string, actorId: string): Promise<void> {
  await prisma.$transaction(async (transaction) => {
    const drive = await transaction.recruitmentDrive.findUnique({ where: { id } });
    if (!drive) throw new DriveNotFoundError('Recruitment drive not found.');

    await transaction.recruitmentDrive.delete({ where: { id } });
    await recordAdminActivity({
      entityType: 'drive',
      action: 'deleted',
      entityId: drive.id,
      title: drive.title,
      actorId,
    }, transaction);
  });
}

export async function listPublicDrives() {
  const drives = await prisma.recruitmentDrive.findMany({
    where: { status: 'published' },
    orderBy: [{ driveDate: 'asc' }, { id: 'asc' }],
    include: { company: true },
  });
  return drives.map(toDriveResponse);
}
