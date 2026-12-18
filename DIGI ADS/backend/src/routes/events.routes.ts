import { Router } from 'express';
import { recordClick, recordView } from '../controllers/events.controller.js';

export const eventsRouter = Router();

eventsRouter.post('/views', recordView);
eventsRouter.post('/clicks', recordClick);
