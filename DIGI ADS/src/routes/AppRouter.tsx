import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ROUTES } from '@/constants';
import { PublicLayout } from '@/layouts/PublicLayout';
import { AdminLayout } from '@/layouts/AdminLayout';
import {
  BrowseJobsPage,
  JobDetailsPage,
  CompaniesPage,
  CompanyDetailsPage,
  InternshipsPage,
  InternshipDetailsPage,
  WalkInsPage,
  WalkInDetailsPage,
  CampaignsPage,
  CampaignDetailsPage,
  AdvertisementsPage,
  AdvertisementDetailsPage,
  RecruitmentDrivesPage,
  SiteContactPage,
  AboutPage,
  StaticInfoPage,
  NotFoundPage,
} from '@/pages/public/PublicPages';
import { GoogleFormApplyPage } from '@/pages/public/GoogleFormApplyPage';
import {
  AdminDashboardPage,
  AdminManageJobsPage,
  AdminManageCompaniesPage,
  AdminManageInternshipsPage,
  AdminManageWalkInsPage,
  AdminManageCampaignsPage,
  AdminManageAdvertisementsPage,
  AdminManageDrivesPage,
  AdminCategoriesPage,
  AdminAnalyticsPage,
  AdminSettingsPage,
  AdminProfilePage,
} from '@/pages/admin/AdminPages';
import { JobAdvertisementFormPage } from '@/pages/admin/JobAdvertisementFormPage';
const HomePage = lazy(() => import('@/pages/public/HomePage'));
const AdminLoginPage = lazy(() => import('@/pages/admin/AdminLoginPage'));

function PageLoader() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
    </div>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public Website Routes */}
          <Route element={<PublicLayout />}>
            <Route path={ROUTES.HOME} element={<HomePage />} />
            <Route path={ROUTES.JOBS} element={<BrowseJobsPage />} />
            <Route path={ROUTES.JOB_DETAILS} element={<JobDetailsPage />} />
            <Route path={ROUTES.JOB_APPLY} element={<GoogleFormApplyPage />} />
            <Route path={ROUTES.COMPANIES} element={<CompaniesPage />} />
            <Route path={ROUTES.COMPANY_DETAILS} element={<CompanyDetailsPage />} />
            <Route path={ROUTES.INTERNSHIPS} element={<InternshipsPage />} />
            <Route path={ROUTES.INTERNSHIP_DETAILS} element={<InternshipDetailsPage />} />
            <Route path={ROUTES.WALK_INS} element={<WalkInsPage />} />
            <Route path={ROUTES.WALK_IN_DETAILS} element={<WalkInDetailsPage />} />
            <Route path={ROUTES.CAMPAIGNS} element={<CampaignsPage />} />
            <Route path={ROUTES.CAMPAIGN_DETAILS} element={<CampaignDetailsPage />} />
            <Route path={ROUTES.ADVERTISEMENTS} element={<AdvertisementsPage />} />
            <Route path={ROUTES.ADVERTISEMENT_DETAILS} element={<AdvertisementDetailsPage />} />
            <Route path={ROUTES.RECRUITMENT_DRIVES} element={<RecruitmentDrivesPage />} />
            <Route path={ROUTES.ABOUT} element={<AboutPage />} />
            <Route
              path={ROUTES.CONTACT}
              element={<SiteContactPage />}
            />
            <Route
              path={ROUTES.PRIVACY}
              element={
                <StaticInfoPage
                  title="Privacy Policy"
                  description="Job applications open in Google Forms. Information entered there is collected and stored in the form owner's Google account and response spreadsheet under Google's terms and privacy practices. Digital Ads stores a random application tracking code and the confirmed submission status so the Apply button can show Applied; it does not store payment details or Google Form answers."
                />
              }
            />
            <Route
              path={ROUTES.TERMS}
              element={
                <StaticInfoPage
                  title="Terms and Conditions"
                  description="There is no Digital Ads application fee. Selecting Apply opens the Google Form. The Apply button changes to Applied after Google Forms confirms that the form was submitted. Submitting an application does not guarantee selection, an interview, or employment."
                />
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* Admin Authentication */}
          <Route path={ROUTES.ADMIN_LOGIN} element={<AdminLoginPage />} />

          {/* Protected Admin Dashboard Routes */}
          <Route element={<AdminLayout />}>
            <Route path={ROUTES.ADMIN_DASHBOARD} element={<AdminDashboardPage />} />
            <Route path={ROUTES.ADMIN_JOBS} element={<AdminManageJobsPage />} />
            <Route path={ROUTES.ADMIN_JOB_NEW} element={<JobAdvertisementFormPage />} />
            <Route path={ROUTES.ADMIN_JOB_EDIT} element={<JobAdvertisementFormPage />} />
            <Route
              path={ROUTES.ADMIN_COMPANIES}
              element={<AdminManageCompaniesPage />}
            />
            <Route
              path={ROUTES.ADMIN_ADS}
              element={<AdminManageAdvertisementsPage />}
            />
            <Route
              path={ROUTES.ADMIN_CAMPAIGNS}
              element={<AdminManageCampaignsPage />}
            />
            <Route
              path={ROUTES.ADMIN_CATEGORIES}
              element={<AdminCategoriesPage />}
            />
            <Route
              path={ROUTES.ADMIN_WALK_INS}
              element={<AdminManageWalkInsPage />}
            />
            <Route
              path={ROUTES.ADMIN_INTERNSHIPS}
              element={<AdminManageInternshipsPage />}
            />
            <Route
              path={ROUTES.ADMIN_DRIVES}
              element={<AdminManageDrivesPage />}
            />
            <Route
              path={ROUTES.ADMIN_ANALYTICS}
              element={<AdminAnalyticsPage />}
            />
            <Route
              path={ROUTES.ADMIN_SETTINGS}
              element={<AdminSettingsPage />}
            />
            <Route
              path={ROUTES.ADMIN_PROFILE}
              element={<AdminProfilePage />}
            />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
