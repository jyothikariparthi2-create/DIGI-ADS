import { Router } from 'express';
import {
  createInternshipController,
  deleteInternshipController,
  getPublicInternshipController,
  listAdminInternshipsController,
  listPublicInternshipsController,
  updateInternshipController,
} from '../controllers/internships.controller.js';
import { authenticateAdmin } from '../middlewares/authenticateAdmin.js';

export const adminInternshipsRouter = Router();
export const publicInternshipsRouter = Router();

adminInternshipsRouter.get('/', authenticateAdmin, listAdminInternshipsController);
adminInternshipsRouter.post('/', authenticateAdmin, createInternshipController);
adminInternshipsRouter.patch('/:id', authenticateAdmin, updateInternshipController);
adminInternshipsRouter.delete('/:id', authenticateAdmin, deleteInternshipController);

publicInternshipsRouter.get('/', listPublicInternshipsController);
publicInternshipsRouter.get('/:slug', getPublicInternshipController);
