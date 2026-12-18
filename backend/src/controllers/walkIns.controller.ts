import type { RequestHandler } from 'express';
import {
  WalkInConflictError,
  WalkInNotFoundError,
  WalkInReferenceError,
  createWalkIn,
  deleteWalkIn,
  getPublicWalkIn,
  listAdminWalkIns,
  listPublicWalkIns,
  updateWalkIn,
} from '../services/walkIns.service.js';
import {
  createWalkInSchema,
  updateWalkInSchema,
  walkInIdParamsSchema,
  walkInSlugParamsSchema,
} from '../validators/walkIns.validator.js';

function handleWalkInError(
  error: unknown,
  res: Parameters<RequestHandler>[1],
  next: Parameters<RequestHandler>[2],
): void {
  if (error instanceof WalkInNotFoundError) {
    res.status(404).json({ error: error.message });
    return;
  }
  if (error instanceof WalkInConflictError) {
    res.status(409).json({ error: error.message });
    return;
  }
  if (error instanceof WalkInReferenceError) {
    res.status(400).json({ error: error.message });
    return;
  }
  next(error);
}

export const listAdminWalkInsController: RequestHandler = async (_req, res, next) => {
  try {
    res.status(200).json({ items: await listAdminWalkIns() });
  } catch (error: unknown) {
    next(error);
  }
};

export const createWalkInController: RequestHandler = async (req, res, next) => {
  const parsed = createWalkInSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid walk-in interview details.', details: parsed.error.issues });
    return;
  }
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  try {
    const item = await createWalkIn(parsed.data, req.adminUser.id);
    res.status(201).json({ item });
  } catch (error: unknown) {
    handleWalkInError(error, res, next);
  }
};

export const updateWalkInController: RequestHandler = async (req, res, next) => {
  const params = walkInIdParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid walk-in interview identifier.' });
    return;
  }
  const parsed = updateWalkInSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid walk-in interview update.', details: parsed.error.issues });
    return;
  }
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  try {
    const item = await updateWalkIn(params.data.id, parsed.data, req.adminUser.id);
    res.status(200).json({ item });
  } catch (error: unknown) {
    handleWalkInError(error, res, next);
  }
};

export const deleteWalkInController: RequestHandler = async (req, res, next) => {
  const params = walkInIdParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid walk-in interview identifier.' });
    return;
  }
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  try {
    await deleteWalkIn(params.data.id, req.adminUser.id);
    res.status(204).end();
  } catch (error: unknown) {
    handleWalkInError(error, res, next);
  }
};

export const listPublicWalkInsController: RequestHandler = async (_req, res, next) => {
  try {
    res.status(200).json({ items: await listPublicWalkIns() });
  } catch (error: unknown) {
    next(error);
  }
};

export const getPublicWalkInController: RequestHandler = async (req, res, next) => {
  const params = walkInSlugParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid walk-in interview slug.' });
    return;
  }

  try {
    const result = await getPublicWalkIn(params.data.slug);
    if (!result) {
      res.status(404).json({ error: 'Walk-in interview not found.' });
      return;
    }
    res.status(200).json(result);
  } catch (error: unknown) {
    next(error);
  }
};
