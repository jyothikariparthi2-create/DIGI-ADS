import { MOCK_JOBS } from '@/data/jobs';
import { MOCK_COMPANIES } from '@/data/companies';
import { MOCK_INTERNSHIPS } from '@/data/internships';
import { MOCK_WALK_INS } from '@/data/walkIns';
import { MOCK_CAMPAIGNS } from '@/data/campaigns';
import { MOCK_ADVERTISEMENTS } from '@/data/advertisements';
import { apiClient } from '@/api/client';

export interface DashboardStats {
  jobs: {
    total: number;
    published: number;
    draft: number;
    expired: number;
    totalViews: number;
    totalClicks: number;
  };
  companies: {
    total: number;
    verified: number;
    activeJobsCount: number;
  };
  internships: {
    total: number;
    active: number;
    totalClicks: number;
  };
  walkIns: {
    total: number;
    upcoming: number;
  };
  campaigns: {
    total: number;
    active: number;
    featured: number;
    totalClicks: number;
  };
  advertisements: {
    total: number;
    active: number;
    featured: number;
    totalViews: number;
  };
}

export interface ActivityItem {
  id: string;
  type: 'job' | 'company' | 'internship' | 'walk-in' | 'drive' | 'campaign' | 'advertisement';
  action: 'created' | 'updated' | 'published' | 'deleted';
  title: string;
  timestamp: string;
  user: string;
}

export interface WeeklyAnalyticsItem {
  date: string;
  name: string;
  jobViews: number;
  applyClicks: number;
  campaigns: number;
}

export interface RecentDashboardJob {
  id: string;
  title: string;
  companyName: string;
  location: string;
  status: 'published' | 'draft' | 'expired' | 'archived';
}

export interface AdminDashboardData {
  stats: DashboardStats;
  weeklyAnalytics: WeeklyAnalyticsItem[];
  recentActivities: ActivityItem[];
  recentJobs: RecentDashboardJob[];
}

/**
 * Calculate dashboard statistics from existing mock data.
 * Future: Replace with API call to GET /api/v1/admin/dashboard/stats
 */
export function getDashboardStats(): DashboardStats {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Jobs stats
  const jobsPublished = MOCK_JOBS.filter(j => j.status === 'published').length;
  const jobsDraft = MOCK_JOBS.filter(j => j.status === 'draft').length;
  const jobsExpired = MOCK_JOBS.filter(j => 
    j.status === 'expired' || new Date(j.applicationDeadline) < today
  ).length;
  const totalJobViews = MOCK_JOBS.reduce((sum, j) => sum + j.viewCount, 0);
  const totalJobClicks = MOCK_JOBS.reduce((sum, j) => sum + j.externalApplyClickCount, 0);

  // Companies stats
  const companiesVerified = MOCK_COMPANIES.filter(c => c.isVerified).length;
  const totalActiveJobs = MOCK_COMPANIES.reduce((sum, c) => sum + c.activeJobsCount, 0);

  // Internships stats
  const internshipsActive = MOCK_INTERNSHIPS.filter(i => 
    i.status === 'published' && new Date(i.applicationDeadline) >= today
  ).length;
  const totalInternshipClicks = MOCK_INTERNSHIPS.reduce((sum, i) => sum + i.externalApplyClickCount, 0);

  // Walk-ins stats
  const walkInsUpcoming = MOCK_WALK_INS.filter(w => 
    w.status === 'published' && new Date(w.interviewDate) >= today
  ).length;

  // Campaigns stats
  const campaignsActive = MOCK_CAMPAIGNS.filter(c => {
    if (c.status !== 'published') return false;
    const start = new Date(c.startDate);
    const end = new Date(c.endDate);
    return start <= today && end >= today;
  }).length;
  const campaignsFeatured = MOCK_CAMPAIGNS.filter(c => c.isFeatured).length;
  const totalCampaignClicks = MOCK_CAMPAIGNS.reduce((sum, c) => sum + c.externalClickCount, 0);

  // Advertisements stats
  const adsActive = MOCK_ADVERTISEMENTS.filter(a => 
    a.status === 'published' && new Date(a.expiryDate) >= today
  ).length;
  const adsFeatured = MOCK_ADVERTISEMENTS.filter(a => a.isFeatured).length;
  const totalAdViews = MOCK_ADVERTISEMENTS.reduce((sum, a) => sum + a.viewCount, 0);

  return {
    jobs: {
      total: MOCK_JOBS.length,
      published: jobsPublished,
      draft: jobsDraft,
      expired: jobsExpired,
      totalViews: totalJobViews,
      totalClicks: totalJobClicks,
    },
    companies: {
      total: MOCK_COMPANIES.length,
      verified: companiesVerified,
      activeJobsCount: totalActiveJobs,
    },
    internships: {
      total: MOCK_INTERNSHIPS.length,
      active: internshipsActive,
      totalClicks: totalInternshipClicks,
    },
    walkIns: {
      total: MOCK_WALK_INS.length,
      upcoming: walkInsUpcoming,
    },
    campaigns: {
      total: MOCK_CAMPAIGNS.length,
      active: campaignsActive,
      featured: campaignsFeatured,
      totalClicks: totalCampaignClicks,
    },
    advertisements: {
      total: MOCK_ADVERTISEMENTS.length,
      active: adsActive,
      featured: adsFeatured,
      totalViews: totalAdViews,
    },
  };
}

/**
 * Get recent admin activities.
 * Future: Replace with API call to GET /api/v1/admin/activities
 */
export function getRecentActivities(): ActivityItem[] {
  // Mock recent activities
  return [
    {
      id: 'act-1',
      type: 'job',
      action: 'published',
      title: 'Senior Full Stack Developer',
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      user: 'Aarav Sharma',
    },
    {
      id: 'act-2',
      type: 'campaign',
      action: 'created',
      title: 'Nexora Cloud Mega Hiring 2026',
      timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
      user: 'Aarav Sharma',
    },
    {
      id: 'act-3',
      type: 'company',
      action: 'updated',
      title: 'FinBridge Technologies',
      timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
      user: 'Aarav Sharma',
    },
    {
      id: 'act-4',
      type: 'advertisement',
      action: 'published',
      title: 'AWS Cloud Practitioner Bootcamp',
      timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
      user: 'Aarav Sharma',
    },
    {
      id: 'act-5',
      type: 'internship',
      action: 'created',
      title: 'Product Design Internship',
      timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      user: 'Aarav Sharma',
    },
  ];
}

/**
 * Get weekly analytics data for charts.
 * Future: Replace with API call to GET /api/v1/admin/analytics/weekly
 */
export function getWeeklyAnalytics() {
  return [
    { name: 'Mon', jobViews: 320, applyClicks: 120, campaigns: 45 },
    { name: 'Tue', jobViews: 450, applyClicks: 165, campaigns: 62 },
    { name: 'Wed', jobViews: 390, applyClicks: 148, campaigns: 55 },
    { name: 'Thu', jobViews: 580, applyClicks: 210, campaigns: 78 },
    { name: 'Fri', jobViews: 720, applyClicks: 245, campaigns: 92 },
    { name: 'Sat', jobViews: 490, applyClicks: 180, campaigns: 68 },
    { name: 'Sun', jobViews: 380, applyClicks: 135, campaigns: 51 },
  ];
}

export async function fetchAdminDashboard(): Promise<AdminDashboardData> {
  const response = await apiClient.get<AdminDashboardData>('/admin/dashboard');
  return response.data;
}
