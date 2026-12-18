import { Router } from 'express';
import { currentAdmin, login, updateCurrentAdmin } from '../controllers/auth.controller.js';
import { authenticateAdmin } from '../middlewares/authenticateAdmin.js';

export const authRouter = Router();

authRouter.post('/login', login);
authRouter.get('/me', authenticateAdmin, currentAdmin);
authRouter.patch('/me', authenticateAdmin, updateCurrentAdmin);
