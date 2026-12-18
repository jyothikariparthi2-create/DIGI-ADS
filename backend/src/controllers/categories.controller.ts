import type { RequestHandler } from 'express';
import {
  CategoryConflictError,
  CategoryInUseError,
  CategoryNotFoundError,
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '../services/categories.service.js';
import { categoryIdParamsSchema, categoryNameSchema } from '../validators/categories.validator.js';

function handleCategoryError(
  error: unknown,
  res: Parameters<RequestHandler>[1],
  next: Parameters<RequestHandler>[2],
): void {
  if (error instanceof CategoryNotFoundError) {
    res.status(404).json({ error: error.message });
    return;
  }
  if (error instanceof CategoryConflictError || error instanceof CategoryInUseError) {
    res.status(409).json({ error: error.message });
    return;
  }
  next(error);
}

export const listCategoriesController: RequestHandler = async (_req, res, next) => {
  try {
    res.status(200).json({ items: await listCategories() });
  } catch (error: unknown) {
    next(error);
  }
};

export const createCategoryController: RequestHandler = async (req, res, next) => {
  const parsed = categoryNameSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid category name.', details: parsed.error.issues });
    return;
  }

  try {
    res.status(201).json({ item: await createCategory(parsed.data) });
  } catch (error: unknown) {
    handleCategoryError(error, res, next);
  }
};

export const updateCategoryController: RequestHandler = async (req, res, next) => {
  const params = categoryIdParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid category identifier.' });
    return;
  }
  const parsed = categoryNameSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid category update.', details: parsed.error.issues });
    return;
  }

  try {
    res.status(200).json({ item: await updateCategory(params.data.id, parsed.data) });
  } catch (error: unknown) {
    handleCategoryError(error, res, next);
  }
};

export const deleteCategoryController: RequestHandler = async (req, res, next) => {
  const params = categoryIdParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid category identifier.' });
    return;
  }

  try {
    await deleteCategory(params.data.id);
    res.status(204).end();
  } catch (error: unknown) {
    handleCategoryError(error, res, next);
  }
};
