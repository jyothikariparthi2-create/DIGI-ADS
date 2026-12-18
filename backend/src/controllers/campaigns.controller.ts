import type { RequestHandler } from 'express';
import {
  CampaignConflictError,
  CampaignDateRangeError,
  CampaignNotFoundError,
  CampaignReferenceError,
  createCampaign,
  deleteCampaign,
  getPublicCampaign,
  listAdminCampaigns,
  listPublicCampaigns,
  updateCampaign,
} from '../services/campaigns.service.js';
import {
  campaignIdParamsSchema,
  campaignSlugParamsSchema,
  createCampaignSchema,
  updateCampaignSchema,
} from '../validators/campaigns.validator.js';

function handleCampaignError(
  error: unknown,
  res: Parameters<RequestHandler>[1],
  next: Parameters<RequestHandler>[2],
): void {
  if (error instanceof CampaignNotFoundError) {
    res.status(404).json({ error: error.message });
    return;
  }
  if (error instanceof CampaignConflictError) {
    res.status(409).json({ error: error.message });
    return;
  }
  if (error instanceof CampaignReferenceError || error instanceof CampaignDateRangeError) {
    res.status(400).json({ error: error.message });
    return;
  }
  next(error);
}

export const listAdminCampaignsController: RequestHandler = async (_req, res, next) => {
  try {
    res.status(200).json({ items: await listAdminCampaigns() });
  } catch (error: unknown) {
    next(error);
  }
};

export const createCampaignController: RequestHandler = async (req, res, next) => {
  const parsed = createCampaignSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid campaign details.', details: parsed.error.issues });
    return;
  }
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  try {
    const item = await createCampaign(parsed.data, req.adminUser.id);
    res.status(201).json({ item });
  } catch (error: unknown) {
    handleCampaignError(error, res, next);
  }
};

export const updateCampaignController: RequestHandler = async (req, res, next) => {
  const params = campaignIdParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid campaign identifier.' });
    return;
  }
  const parsed = updateCampaignSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid campaign update.', details: parsed.error.issues });
    return;
  }
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  try {
    const item = await updateCampaign(params.data.id, parsed.data, req.adminUser.id);
    res.status(200).json({ item });
  } catch (error: unknown) {
    handleCampaignError(error, res, next);
  }
};

export const deleteCampaignController: RequestHandler = async (req, res, next) => {
  const params = campaignIdParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid campaign identifier.' });
    return;
  }
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  try {
    await deleteCampaign(params.data.id, req.adminUser.id);
    res.status(204).end();
  } catch (error: unknown) {
    handleCampaignError(error, res, next);
  }
};

export const listPublicCampaignsController: RequestHandler = async (_req, res, next) => {
  try {
    res.status(200).json({ items: await listPublicCampaigns() });
  } catch (error: unknown) {
    next(error);
  }
};

export const getPublicCampaignController: RequestHandler = async (req, res, next) => {
  const params = campaignSlugParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid campaign slug.' });
    return;
  }

  try {
    const result = await getPublicCampaign(params.data.slug);
    if (!result) {
      res.status(404).json({ error: 'Campaign not found.' });
      return;
    }
    res.status(200).json(result);
  } catch (error: unknown) {
    next(error);
  }
};
