import type { RequestHandler } from 'express';
import {
  InternshipConflictError,
  InternshipDateRangeError,
  InternshipNotFoundError,
  InternshipReferenceError,
  createInternship,
  deleteInternship,
  getPublicInternship,
  listAdminInternships,
  listPublicInternships,
  updateInternship,
} from '../services/internships.service.js';
import {
  createInternshipSchema,
  internshipIdParamsSchema,
  internshipSlugParamsSchema,
  updateInternshipSchema,
} from '../validators/internships.validator.js';

function handleInternshipError(
  error: unknown,
  res: Parameters<RequestHandler>[1],
  next: Parameters<RequestHandler>[2],
): void {
  if (error instanceof InternshipNotFoundError) {
    res.status(404).json({ error: error.message });
    return;
  }
  if (error instanceof InternshipConflictError) {
    res.status(409).json({ error: error.message });
    return;
  }
  if (error instanceof InternshipReferenceError || error instanceof InternshipDateRangeError) {
    res.status(400).json({ error: error.message });
    return;
  }
  next(error);
}

export const listAdminInternshipsController: RequestHandler = async (_req, res, next) => {
  try {
    res.status(200).json({ items: await listAdminInternships() });
  } catch (error: unknown) {
    next(error);
  }
};

export const createInternshipController: RequestHandler = async (req, res, next) => {
  const parsed = createInternshipSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid internship details.', details: parsed.error.issues });
    return;
  }
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  try {
    const item = await createInternship(parsed.data, req.adminUser.id);
    res.status(201).json({ item });
  } catch (error: unknown) {
    handleInternshipError(error, res, next);
  }
};

export const updateInternshipController: RequestHandler = async (req, res, next) => {
  const params = internshipIdParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid internship identifier.' });
    return;
  }
  const parsed = updateInternshipSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid internship update.', details: parsed.error.issues });
    return;
  }
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  try {
    const item = await updateInternship(params.data.id, parsed.data, req.adminUser.id);
    res.status(200).json({ item });
  } catch (error: unknown) {
    handleInternshipError(error, res, next);
  }
};

export const deleteInternshipController: RequestHandler = async (req, res, next) => {
  const params = internshipIdParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid internship identifier.' });
    return;
  }
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  try {
    await deleteInternship(params.data.id, req.adminUser.id);
    res.status(204).end();
  } catch (error: unknown) {
    handleInternshipError(error, res, next);
  }
};

export const listPublicInternshipsController: RequestHandler = async (_req, res, next) => {
  try {
    res.status(200).json({ items: await listPublicInternships() });
  } catch (error: unknown) {
    next(error);
  }
};

export const getPublicInternshipController: RequestHandler = async (req, res, next) => {
  const params = internshipSlugParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid internship slug.' });
    return;
  }

  try {
    const result = await getPublicInternship(params.data.slug);
    if (!result) {
      res.status(404).json({ error: 'Internship not found.' });
      return;
    }
    res.status(200).json(result);
  } catch (error: unknown) {
    next(error);
  }
};
