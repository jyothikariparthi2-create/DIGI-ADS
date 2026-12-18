import type { RequestHandler } from 'express';
import {
  AdvertisementConflictError,
  AdvertisementDateRangeError,
  AdvertisementNotFoundError,
  createPlacement,
  createPromotion,
  deletePlacement,
  deletePromotion,
  getPublicPromotion,
  listAdminPlacements,
  listAdminPromotions,
  listPublicPlacements,
  listPublicPromotions,
  updatePlacement,
  updatePromotion,
} from '../services/advertisements.service.js';
import {
  advertisementIdParamsSchema,
  advertisementSlugParamsSchema,
  createPromotionSchema,
  createPromotionalAdSchema,
  updatePromotionSchema,
  updatePromotionalAdSchema,
} from '../validators/advertisements.validator.js';

function handleAdvertisementError(
  error: unknown,
  res: Parameters<RequestHandler>[1],
  next: Parameters<RequestHandler>[2],
): void {
  if (error instanceof AdvertisementNotFoundError) {
    res.status(404).json({ error: error.message });
    return;
  }
  if (error instanceof AdvertisementConflictError) {
    res.status(409).json({ error: error.message });
    return;
  }
  if (error instanceof AdvertisementDateRangeError) {
    res.status(400).json({ error: error.message });
    return;
  }
  next(error);
}

export const listAdminPlacementsController: RequestHandler = async (_req, res, next) => {
  try {
    res.status(200).json({ items: await listAdminPlacements() });
  } catch (error: unknown) {
    next(error);
  }
};

export const createPlacementController: RequestHandler = async (req, res, next) => {
  const parsed = createPromotionalAdSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid advertisement details.', details: parsed.error.issues });
    return;
  }
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  try {
    res.status(201).json({ item: await createPlacement(parsed.data, req.adminUser.id) });
  } catch (error: unknown) {
    handleAdvertisementError(error, res, next);
  }
};

export const updatePlacementController: RequestHandler = async (req, res, next) => {
  const params = advertisementIdParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid advertisement identifier.' });
    return;
  }
  const parsed = updatePromotionalAdSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid advertisement update.', details: parsed.error.issues });
    return;
  }
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  try {
    res.status(200).json({ item: await updatePlacement(params.data.id, parsed.data, req.adminUser.id) });
  } catch (error: unknown) {
    handleAdvertisementError(error, res, next);
  }
};

export const deletePlacementController: RequestHandler = async (req, res, next) => {
  const params = advertisementIdParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid advertisement identifier.' });
    return;
  }
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  try {
    await deletePlacement(params.data.id, req.adminUser.id);
    res.status(204).end();
  } catch (error: unknown) {
    handleAdvertisementError(error, res, next);
  }
};

export const listAdminPromotionsController: RequestHandler = async (_req, res, next) => {
  try {
    res.status(200).json({ items: await listAdminPromotions() });
  } catch (error: unknown) {
    next(error);
  }
};

export const createPromotionController: RequestHandler = async (req, res, next) => {
  const parsed = createPromotionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid promotion details.', details: parsed.error.issues });
    return;
  }
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  try {
    res.status(201).json({ item: await createPromotion(parsed.data, req.adminUser.id) });
  } catch (error: unknown) {
    handleAdvertisementError(error, res, next);
  }
};

export const updatePromotionController: RequestHandler = async (req, res, next) => {
  const params = advertisementIdParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid promotion identifier.' });
    return;
  }
  const parsed = updatePromotionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid promotion update.', details: parsed.error.issues });
    return;
  }
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  try {
    res.status(200).json({ item: await updatePromotion(params.data.id, parsed.data, req.adminUser.id) });
  } catch (error: unknown) {
    handleAdvertisementError(error, res, next);
  }
};

export const deletePromotionController: RequestHandler = async (req, res, next) => {
  const params = advertisementIdParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid promotion identifier.' });
    return;
  }
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  try {
    await deletePromotion(params.data.id, req.adminUser.id);
    res.status(204).end();
  } catch (error: unknown) {
    handleAdvertisementError(error, res, next);
  }
};

export const listPublicPromotionsController: RequestHandler = async (_req, res, next) => {
  try {
    res.status(200).json({ items: await listPublicPromotions() });
  } catch (error: unknown) {
    next(error);
  }
};

export const getPublicPromotionController: RequestHandler = async (req, res, next) => {
  const params = advertisementSlugParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid advertisement slug.' });
    return;
  }
  try {
    const result = await getPublicPromotion(params.data.slug);
    if (!result) {
      res.status(404).json({ error: 'Advertisement not found.' });
      return;
    }
    res.status(200).json(result);
  } catch (error: unknown) {
    next(error);
  }
};

export const listPublicPlacementsController: RequestHandler = async (_req, res, next) => {
  try {
    res.status(200).json({ items: await listPublicPlacements() });
  } catch (error: unknown) {
    next(error);
  }
};
