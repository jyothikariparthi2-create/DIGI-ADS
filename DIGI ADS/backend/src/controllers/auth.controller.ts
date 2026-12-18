import type { RequestHandler } from 'express';
import {
  AdminEmailConflictError,
  loginAdmin,
  updateAdminProfile,
} from '../services/auth.service.js';
import { loginSchema, updateAdminProfileSchema } from '../validators/auth.validator.js';

export const login: RequestHandler = async (req, res, next) => {
  const result = loginSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ error: 'Invalid login request.' });
    return;
  }

  try {
    const session = await loginAdmin(result.data.email, result.data.password);
    if (!session) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    res.status(200).json(session);
  } catch (error: unknown) {
    next(error);
  }
};

export const currentAdmin: RequestHandler = (req, res) => {
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  res.status(200).json({ user: req.adminUser });
};

export const updateCurrentAdmin: RequestHandler = async (req, res, next) => {
  if (!req.adminUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const result = updateAdminProfileSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ error: 'Invalid profile details.', details: result.error.issues });
    return;
  }

  try {
    const user = await updateAdminProfile(req.adminUser.id, result.data);
    res.status(200).json({ user });
  } catch (error: unknown) {
    if (error instanceof AdminEmailConflictError) {
      res.status(409).json({ error: error.message });
      return;
    }
    next(error);
  }
};
