import { Router } from 'express';
import {
  createCompanyController,
  deleteCompanyController,
  getAdminCompanyOptionsController,
  getPublicCompanyController,
  listAdminCompaniesController,
  listPublicCompaniesController,
  updateCompanyController,
} from '../controllers/companies.controller.js';
import { authenticateAdmin } from '../middlewares/authenticateAdmin.js';

export const adminCompaniesRouter = Router();
export const publicCompaniesRouter = Router();

adminCompaniesRouter.get('/', authenticateAdmin, listAdminCompaniesController);
adminCompaniesRouter.get('/options', authenticateAdmin, getAdminCompanyOptionsController);
adminCompaniesRouter.post('/', authenticateAdmin, createCompanyController);
adminCompaniesRouter.patch('/:id', authenticateAdmin, updateCompanyController);
adminCompaniesRouter.delete('/:id', authenticateAdmin, deleteCompanyController);

publicCompaniesRouter.get('/', listPublicCompaniesController);
publicCompaniesRouter.get('/:slug', getPublicCompanyController);
