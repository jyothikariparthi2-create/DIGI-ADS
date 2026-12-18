import { Router } from 'express';
import { authRouter } from './auth.routes.js';
import { dashboardRouter } from './dashboard.routes.js';
import { eventsRouter } from './events.routes.js';
import { adminCompaniesRouter, publicCompaniesRouter } from './companies.routes.js';
import { adminJobsRouter, publicJobsRouter } from './jobs.routes.js';
import { adminAdvertisementsRouter, publicAdvertisementsRouter } from './advertisements.routes.js';
import { adminCampaignsRouter, publicCampaignsRouter } from './campaigns.routes.js';
import { adminWalkInsRouter, publicWalkInsRouter } from './walkIns.routes.js';
import { adminInternshipsRouter, publicInternshipsRouter } from './internships.routes.js';
import { adminDrivesRouter, publicDrivesRouter } from './drives.routes.js';
import { adminSettingsRouter, publicSettingsRouter } from './settings.routes.js';
import { adminCategoriesRouter, publicCategoriesRouter } from './categories.routes.js';
import { externalJobApplicationsRouter } from './externalJobApplications.routes.js';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'digital-ads-api' });
});

apiRouter.use('/auth', authRouter);
apiRouter.use('/admin/dashboard', dashboardRouter);
apiRouter.use('/admin/jobs', adminJobsRouter);
apiRouter.use('/admin/companies', adminCompaniesRouter);
apiRouter.use('/admin/advertisements', adminAdvertisementsRouter);
apiRouter.use('/admin/campaigns', adminCampaignsRouter);
apiRouter.use('/admin/walk-ins', adminWalkInsRouter);
apiRouter.use('/admin/internships', adminInternshipsRouter);
apiRouter.use('/admin/recruitment-drives', adminDrivesRouter);
apiRouter.use('/admin/settings', adminSettingsRouter);
apiRouter.use('/admin/categories', adminCategoriesRouter);
apiRouter.use('/google-form-applications', externalJobApplicationsRouter);
apiRouter.use('/events', eventsRouter);
apiRouter.use('/companies', publicCompaniesRouter);
apiRouter.use('/advertisements', publicAdvertisementsRouter);
apiRouter.use('/campaigns', publicCampaignsRouter);
apiRouter.use('/walk-ins', publicWalkInsRouter);
apiRouter.use('/internships', publicInternshipsRouter);
apiRouter.use('/recruitment-drives', publicDrivesRouter);
apiRouter.use('/settings', publicSettingsRouter);
apiRouter.use('/categories', publicCategoriesRouter);
apiRouter.use('/jobs', publicJobsRouter);
