import { Router } from 'express';
import {
  createCampaignController,
  deleteCampaignController,
  getPublicCampaignController,
  listAdminCampaignsController,
  listPublicCampaignsController,
  updateCampaignController,
} from '../controllers/campaigns.controller.js';
import { authenticateAdmin } from '../middlewares/authenticateAdmin.js';

export const adminCampaignsRouter = Router();
export const publicCampaignsRouter = Router();

adminCampaignsRouter.get('/', authenticateAdmin, listAdminCampaignsController);
adminCampaignsRouter.post('/', authenticateAdmin, createCampaignController);
adminCampaignsRouter.patch('/:id', authenticateAdmin, updateCampaignController);
adminCampaignsRouter.delete('/:id', authenticateAdmin, deleteCampaignController);

publicCampaignsRouter.get('/', listPublicCampaignsController);
publicCampaignsRouter.get('/:slug', getPublicCampaignController);
