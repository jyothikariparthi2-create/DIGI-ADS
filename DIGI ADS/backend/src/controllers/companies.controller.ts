import type { RequestHandler } from 'express';
import {
  CompanyConflictError,
  CompanyInUseError,
  CompanyNotFoundError,
  createCompany,
  deleteCompany,
  getAdminCompanyOptions,
  getPublicCompany,
  listAdminCompanies,
  listCompanies,
  updateCompany,
} from '../services/companies.service.js';
import {
  companyIdParamsSchema,
  companySlugParamsSchema,
  createCompanySchema,
  updateCompanySchema,
} from '../validators/companies.validator.js';

function handleCompanyError(
  error: unknown,
  res: Parameters<RequestHandler>[1],
  next: Parameters<RequestHandler>[2],
): void {
  if (error instanceof CompanyNotFoundError) {
    res.status(404).json({ error: error.message });
    return;
  }
  if (error instanceof CompanyConflictError || error instanceof CompanyInUseError) {
    res.status(409).json({ error: error.message });
    return;
  }
  next(error);
}

export const listAdminCompaniesController: RequestHandler = async (_req, res, next) => {
  try {
    res.status(200).json({ items: await listAdminCompanies() });
  } catch (error: unknown) {
    next(error);
  }
};

export const getAdminCompanyOptionsController: RequestHandler = async (_req, res, next) => {
  try {
    res.status(200).json({ items: await getAdminCompanyOptions() });
  } catch (error: unknown) {
    next(error);
  }
};

export const createCompanyController: RequestHandler = async (req, res, next) => {
  const parsed = createCompanySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid company details.', details: parsed.error.issues });
    return;
  }
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  try {
    const item = await createCompany(parsed.data, req.adminUser.id);
    res.status(201).json({ item });
  } catch (error: unknown) {
    handleCompanyError(error, res, next);
  }
};

export const updateCompanyController: RequestHandler = async (req, res, next) => {
  const params = companyIdParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid company identifier.' });
    return;
  }
  const parsed = updateCompanySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid company update.', details: parsed.error.issues });
    return;
  }
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  try {
    const item = await updateCompany(params.data.id, parsed.data, req.adminUser.id);
    res.status(200).json({ item });
  } catch (error: unknown) {
    handleCompanyError(error, res, next);
  }
};

export const deleteCompanyController: RequestHandler = async (req, res, next) => {
  const params = companyIdParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid company identifier.' });
    return;
  }
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  try {
    await deleteCompany(params.data.id, req.adminUser.id);
    res.status(204).end();
  } catch (error: unknown) {
    handleCompanyError(error, res, next);
  }
};

export const listPublicCompaniesController: RequestHandler = async (_req, res, next) => {
  try {
    res.status(200).json({ items: await listCompanies() });
  } catch (error: unknown) {
    next(error);
  }
};

export const getPublicCompanyController: RequestHandler = async (req, res, next) => {
  const params = companySlugParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid company slug.' });
    return;
  }

  try {
    const result = await getPublicCompany(params.data.slug);
    if (!result) {
      res.status(404).json({ error: 'Company not found.' });
      return;
    }
    res.status(200).json(result);
  } catch (error: unknown) {
    next(error);
  }
};
