import type { RequestHandler } from 'express';
import {
  DriveConflictError,
  DriveNotFoundError,
  DriveReferenceError,
  createDrive,
  deleteDrive,
  listAdminDrives,
  listPublicDrives,
  updateDrive,
} from '../services/drives.service.js';
import {
  createDriveSchema,
  driveIdParamsSchema,
  updateDriveSchema,
} from '../validators/drives.validator.js';

function handleDriveError(
  error: unknown,
  res: Parameters<RequestHandler>[1],
  next: Parameters<RequestHandler>[2],
): void {
  if (error instanceof DriveNotFoundError) {
    res.status(404).json({ error: error.message });
    return;
  }
  if (error instanceof DriveConflictError) {
    res.status(409).json({ error: error.message });
    return;
  }
  if (error instanceof DriveReferenceError) {
    res.status(400).json({ error: error.message });
    return;
  }
  next(error);
}

export const listAdminDrivesController: RequestHandler = async (_req, res, next) => {
  try {
    res.status(200).json({ items: await listAdminDrives() });
  } catch (error: unknown) {
    next(error);
  }
};

export const createDriveController: RequestHandler = async (req, res, next) => {
  const parsed = createDriveSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid recruitment drive details.', details: parsed.error.issues });
    return;
  }
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  try {
    const item = await createDrive(parsed.data, req.adminUser.id);
    res.status(201).json({ item });
  } catch (error: unknown) {
    handleDriveError(error, res, next);
  }
};

export const updateDriveController: RequestHandler = async (req, res, next) => {
  const params = driveIdParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid recruitment drive identifier.' });
    return;
  }
  const parsed = updateDriveSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid recruitment drive update.', details: parsed.error.issues });
    return;
  }
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  try {
    const item = await updateDrive(params.data.id, parsed.data, req.adminUser.id);
    res.status(200).json({ item });
  } catch (error: unknown) {
    handleDriveError(error, res, next);
  }
};

export const deleteDriveController: RequestHandler = async (req, res, next) => {
  const params = driveIdParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid recruitment drive identifier.' });
    return;
  }
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  try {
    await deleteDrive(params.data.id, req.adminUser.id);
    res.status(204).end();
  } catch (error: unknown) {
    handleDriveError(error, res, next);
  }
};

export const listPublicDrivesController: RequestHandler = async (_req, res, next) => {
  try {
    res.status(200).json({ items: await listPublicDrives() });
  } catch (error: unknown) {
    next(error);
  }
};
