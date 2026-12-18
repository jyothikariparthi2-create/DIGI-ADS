import type { RequestHandler } from 'express';
import { getSiteSettings, updateSiteSettings } from '../services/settings.service.js';
import { updateSiteSettingsSchema } from '../validators/settings.validator.js';

export const getPublicSettingsController: RequestHandler = async (_req, res, next) => {
  try {
    res.status(200).json({ settings: await getSiteSettings() });
  } catch (error: unknown) {
    next(error);
  }
};

export const getAdminSettingsController: RequestHandler = async (_req, res, next) => {
  try {
    res.status(200).json({ settings: await getSiteSettings() });
  } catch (error: unknown) {
    next(error);
  }
};

export const updateAdminSettingsController: RequestHandler = async (req, res, next) => {
  const parsed = updateSiteSettingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid site settings.', details: parsed.error.issues });
    return;
  }

  try {
    res.status(200).json({ settings: await updateSiteSettings(parsed.data) });
  } catch (error: unknown) {
    next(error);
  }
};
