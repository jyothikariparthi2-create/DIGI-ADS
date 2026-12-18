import { Router } from 'express';
import {
  createDriveController,
  deleteDriveController,
  listAdminDrivesController,
  listPublicDrivesController,
  updateDriveController,
} from '../controllers/drives.controller.js';
import { authenticateAdmin } from '../middlewares/authenticateAdmin.js';

export const adminDrivesRouter = Router();
export const publicDrivesRouter = Router();

adminDrivesRouter.get('/', authenticateAdmin, listAdminDrivesController);
adminDrivesRouter.post('/', authenticateAdmin, createDriveController);
adminDrivesRouter.patch('/:id', authenticateAdmin, updateDriveController);
adminDrivesRouter.delete('/:id', authenticateAdmin, deleteDriveController);

publicDrivesRouter.get('/', listPublicDrivesController);
