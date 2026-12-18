import type { RequestHandler } from 'express';
import {
  JobConflictError,
  JobNotFoundError,
  JobReferenceError,
  JobValidationError,
  createAdminJob,
  deleteAdminJob,
  getAdminJob,
  getPublicJob,
  listAdminJobs,
  listPublicJobs,
  updateAdminJob,
} from '../services/jobs.service.js';
import {
  createJobSchema,
  jobIdParamsSchema,
  jobSlugParamsSchema,
  listAdminJobsSchema,
  updateJobSchema,
} from '../validators/jobs.validator.js';

function handleJobError(
  error: unknown,
  res: Parameters<RequestHandler>[1],
  next: Parameters<RequestHandler>[2],
): void {
  if (error instanceof JobNotFoundError) {
    res.status(404).json({ error: error.message });
    return;
  }
  if (error instanceof JobConflictError) {
    res.status(409).json({ error: error.message });
    return;
  }
  if (error instanceof JobReferenceError || error instanceof JobValidationError) {
    res.status(400).json({ error: error.message });
    return;
  }
  if (isPrismaCode(error, 'P2002')) {
    res.status(409).json({ error: 'A job with this slug already exists.' });
    return;
  }
  next(error);
}

export const listAdminJobsController: RequestHandler = async (req, res, next) => {
  const parsed = listAdminJobsSchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid job list filters.', details: parsed.error.issues });
    return;
  }

  try {
    res.status(200).json(await listAdminJobs(parsed.data));
  } catch (error: unknown) {
    next(error);
  }
};

export const getAdminJobController: RequestHandler = async (req, res, next) => {
  const parsed = jobIdParamsSchema.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid job identifier.' });
    return;
  }

  try {
    res.status(200).json({ item: await getAdminJob(parsed.data.id) });
  } catch (error: unknown) {
    handleJobError(error, res, next);
  }
};

export const createAdminJobController: RequestHandler = async (req, res, next) => {
  const parsed = createJobSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid job details.', details: parsed.error.issues });
    return;
  }
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  try {
    const item = await createAdminJob(parsed.data, req.adminUser.id);
    res.status(201).json({ item });
  } catch (error: unknown) {
    handleJobError(error, res, next);
  }
};

export const updateAdminJobController: RequestHandler = async (req, res, next) => {
  const params = jobIdParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid job identifier.' });
    return;
  }
  const parsed = updateJobSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid job update.', details: parsed.error.issues });
    return;
  }
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  try {
    const item = await updateAdminJob(params.data.id, parsed.data, req.adminUser.id);
    res.status(200).json({ item });
  } catch (error: unknown) {
    handleJobError(error, res, next);
  }
};

export const deleteAdminJobController: RequestHandler = async (req, res, next) => {
  const params = jobIdParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid job identifier.' });
    return;
  }
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  try {
    await deleteAdminJob(params.data.id, req.adminUser.id);
    res.status(204).end();
  } catch (error: unknown) {
    handleJobError(error, res, next);
  }
};

export const listPublicJobsController: RequestHandler = async (_req, res, next) => {
  try {
    res.status(200).json({ items: await listPublicJobs() });
  } catch (error: unknown) {
    next(error);
  }
};

export const getPublicJobController: RequestHandler = async (req, res, next) => {
  const parsed = jobSlugParamsSchema.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid job slug.' });
    return;
  }

  try {
    const result = await getPublicJob(parsed.data.slug);
    if (!result) {
      res.status(404).json({ error: 'Job not found.' });
      return;
    }
    res.status(200).json(result);
  } catch (error: unknown) {
    next(error);
  }
};

function isPrismaCode(error: unknown, code: string): boolean {
  return typeof error === 'object'
    && error !== null
    && 'code' in error
    && error.code === code;
}
