import { Router } from 'express';
import {
  adminJobApplicationFileController,
  adminJobApplicationsController,
  adminUpdateJobApplicationStatusController,
} from '../controllers/applications.controller.js';
import { authenticateAdmin } from '../middlewares/authenticateAdmin.js';

export const adminApplicationsRouter = Router();

adminApplicationsRouter.use(authenticateAdmin);
adminApplicationsRouter.get('/', adminJobApplicationsController);
adminApplicationsRouter.patch('/:id/status', adminUpdateJobApplicationStatusController);
adminApplicationsRouter.get('/:id/files/:kind', adminJobApplicationFileController);
