import { Router } from 'express';
import {
  createCategoryController,
  deleteCategoryController,
  listCategoriesController,
  updateCategoryController,
} from '../controllers/categories.controller.js';
import { authenticateAdmin } from '../middlewares/authenticateAdmin.js';

export const adminCategoriesRouter = Router();
export const publicCategoriesRouter = Router();

adminCategoriesRouter.use(authenticateAdmin);
adminCategoriesRouter.get('/', listCategoriesController);
adminCategoriesRouter.post('/', createCategoryController);
adminCategoriesRouter.patch('/:id', updateCategoryController);
adminCategoriesRouter.delete('/:id', deleteCategoryController);

publicCategoriesRouter.get('/', listCategoriesController);
