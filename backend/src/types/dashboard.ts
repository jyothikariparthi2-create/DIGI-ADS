export const dashboardEntityTypes = [
  'job',
  'company',
  'internship',
  'walk-in',
  'drive',
  'campaign',
  'advertisement',
] as const;

export type DashboardEntityType = (typeof dashboardEntityTypes)[number];

export const adminActivityActions = [
  'created',
  'updated',
  'published',
  'deleted',
] as const;

export type AdminActivityAction = (typeof adminActivityActions)[number];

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

export interface WeeklyAnalyticsItem {
  date: string;
  name: string;
  jobViews: number;
  applyClicks: number;
  campaigns: number;
}

export interface DashboardActivityItem {
  id: string;
  type: DashboardEntityType;
  action: AdminActivityAction;
  title: string;
  timestamp: string;
  user: string;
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
  recentActivities: DashboardActivityItem[];
  recentJobs: RecentDashboardJob[];
}
