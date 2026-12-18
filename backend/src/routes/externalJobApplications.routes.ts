import { Router } from 'express';
import {
  beginExternalJobApplicationController,
  externalJobApplicationStatusController,
  externalJobApplicationWebhookController,
} from '../controllers/externalJobApplications.controller.js';

export const externalJobApplicationsRouter = Router();

externalJobApplicationsRouter.post('/webhook', externalJobApplicationWebhookController);
externalJobApplicationsRouter.get('/status', externalJobApplicationStatusController);
externalJobApplicationsRouter.post('/', beginExternalJobApplicationController);
