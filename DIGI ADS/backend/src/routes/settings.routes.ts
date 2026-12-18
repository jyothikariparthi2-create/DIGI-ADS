import { Router } from 'express';
import {
  getAdminSettingsController,
  getPublicSettingsController,
  updateAdminSettingsController,
} from '../controllers/settings.controller.js';
import { authenticateAdmin } from '../middlewares/authenticateAdmin.js';

export const adminSettingsRouter = Router();
export const publicSettingsRouter = Router();

adminSettingsRouter.get('/', authenticateAdmin, getAdminSettingsController);
adminSettingsRouter.put('/', authenticateAdmin, updateAdminSettingsController);

publicSettingsRouter.get('/', getPublicSettingsController);
