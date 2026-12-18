import type { RequestHandler } from 'express';
import { getAdminDashboard } from '../services/dashboard.service.js';

export const getDashboard: RequestHandler = async (_req, res, next) => {
  try {
    res.status(200).json(await getAdminDashboard());
  } catch (error: unknown) {
    next(error);
  }
};
