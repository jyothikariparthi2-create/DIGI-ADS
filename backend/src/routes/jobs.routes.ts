import { Router } from 'express';
import {
  createAdminJobController,
  deleteAdminJobController,
  getAdminJobController,
  getPublicJobController,
  listAdminJobsController,
  listPublicJobsController,
  updateAdminJobController,
} from '../controllers/jobs.controller.js';
import { authenticateAdmin } from '../middlewares/authenticateAdmin.js';

export const adminJobsRouter = Router();
export const publicJobsRouter = Router();

adminJobsRouter.get('/', authenticateAdmin, listAdminJobsController);
adminJobsRouter.post('/', authenticateAdmin, createAdminJobController);
adminJobsRouter.get('/:id', authenticateAdmin, getAdminJobController);
adminJobsRouter.patch('/:id', authenticateAdmin, updateAdminJobController);
adminJobsRouter.delete('/:id', authenticateAdmin, deleteAdminJobController);

publicJobsRouter.get('/', listPublicJobsController);
publicJobsRouter.get('/:slug', getPublicJobController);
