import { Router } from 'express';
import {
  createWalkInController,
  deleteWalkInController,
  getPublicWalkInController,
  listAdminWalkInsController,
  listPublicWalkInsController,
  updateWalkInController,
} from '../controllers/walkIns.controller.js';
import { authenticateAdmin } from '../middlewares/authenticateAdmin.js';

export const adminWalkInsRouter = Router();
export const publicWalkInsRouter = Router();

adminWalkInsRouter.get('/', authenticateAdmin, listAdminWalkInsController);
adminWalkInsRouter.post('/', authenticateAdmin, createWalkInController);
adminWalkInsRouter.patch('/:id', authenticateAdmin, updateWalkInController);
adminWalkInsRouter.delete('/:id', authenticateAdmin, deleteWalkInController);

publicWalkInsRouter.get('/', listPublicWalkInsController);
publicWalkInsRouter.get('/:slug', getPublicWalkInController);
