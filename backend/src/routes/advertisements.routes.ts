import { Router } from 'express';
import {
  createPlacementController,
  createPromotionController,
  deletePlacementController,
  deletePromotionController,
  getPublicPromotionController,
  listAdminPlacementsController,
  listAdminPromotionsController,
  listPublicPlacementsController,
  listPublicPromotionsController,
  updatePlacementController,
  updatePromotionController,
} from '../controllers/advertisements.controller.js';
import { authenticateAdmin } from '../middlewares/authenticateAdmin.js';

export const adminAdvertisementsRouter = Router();
export const publicAdvertisementsRouter = Router();

adminAdvertisementsRouter.get('/placements', authenticateAdmin, listAdminPlacementsController);
adminAdvertisementsRouter.post('/placements', authenticateAdmin, createPlacementController);
adminAdvertisementsRouter.patch('/placements/:id', authenticateAdmin, updatePlacementController);
adminAdvertisementsRouter.delete('/placements/:id', authenticateAdmin, deletePlacementController);

adminAdvertisementsRouter.get('/promotions', authenticateAdmin, listAdminPromotionsController);
adminAdvertisementsRouter.post('/promotions', authenticateAdmin, createPromotionController);
adminAdvertisementsRouter.patch('/promotions/:id', authenticateAdmin, updatePromotionController);
adminAdvertisementsRouter.delete('/promotions/:id', authenticateAdmin, deletePromotionController);

publicAdvertisementsRouter.get('/promotional-ads', listPublicPlacementsController);
publicAdvertisementsRouter.get('/', listPublicPromotionsController);
publicAdvertisementsRouter.get('/:slug', getPublicPromotionController);
