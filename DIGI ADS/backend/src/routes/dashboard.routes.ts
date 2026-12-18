import { Router } from 'express';
import { getDashboard } from '../controllers/dashboard.controller.js';
import { authenticateAdmin } from '../middlewares/authenticateAdmin.js';

export const dashboardRouter = Router();

dashboardRouter.get('/', authenticateAdmin, getDashboard);
