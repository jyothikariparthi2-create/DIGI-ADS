import { useState, useMemo, useEffect, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  Plus,
  Briefcase,
  Building2,
  MousePointerClick,
  Eye,
  Users,
  GraduationCap,
  Megaphone,
  Tag,
  ExternalLink,
  FileText,
  CheckCircle,
  Trash2,
  Star,
} from 'lucide-react';
import { toast } from 'sonner';
import { MOCK_COMPANIES } from '@/data/companies';
import { MOCK_INTERNSHIPS } from '@/data/internships';
import { MOCK_WALK_INS } from '@/data/walkIns';
import { MOCK_CAMPAIGNS } from '@/data/campaigns';
import { MOCK_ADVERTISEMENTS } from '@/data/advertisements';
import { MOCK_RECRUITMENT_DRIVES } from '@/data/promotionalAds';
import { ROUTES } from '@/constants';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { StatCard } from '@/components/admin/StatCard';
import { DataTable } from '@/components/admin/DataTable';
import { SearchBar } from '@/components/admin/SearchBar';
import { Pagination } from '@/components/admin/Pagination';
import { QuickActionCard } from '@/components/admin/QuickActionCard';
import { AdminStatusBadge } from '@/components/admin/AdminStatusBadge';
import {
  fetchAdminDashboard,
  type AdminDashboardData,
} from '@/services/dashboardService';
import { apiClient } from '@/api/client';
import { setExternalRedirectsEnabled } from '@/services/clickTrackingService';
import { useAuth } from '@/context/AuthContext';
import { useJobCategories } from '@/context/JobCategoriesContext';
import { categoryService, type JobCategoryRecord } from '@/services/categoryService';
import type { ManagedJobAdvertisement, Company, PublicationStatus, PromotionalAd } from '@/types';
import { Modal } from '@/components/ui/Modal';

/* ══════════════════════════════════════════════════════════════════════════
   DASHBOARD OVERVIEW PAGE
══════════════════════════════════════════════════════════════════════════ */

export function AdminDashboardPage() {
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(false);

    fetchAdminDashboard()
      .then((data) => {
        if (active) setDashboard(data);
      })
      .catch((error: unknown) => {
        console.error('Unable to load admin dashboard data.', error);
        if (active) {
          setDashboard(null);
          setLoadError(true);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const stats = dashboard?.stats;
  const activities = dashboard?.recentActivities ?? [];
  const weeklyData = dashboard?.weeklyAnalytics ?? [];
  const recentJobs = dashboard?.recentJobs ?? [];

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'job': return Briefcase;
      case 'company': return Building2;
      case 'internship': return GraduationCap;
      case 'walk-in': return Users;
      case 'drive': return Users;
      case 'campaign': return Megaphone;
      case 'advertisement': return Tag;
      default: return FileText;
    }
  };

  const getActivityColor = (action: string) => {
    switch (action) {
      case 'created': return 'text-emerald-600 bg-emerald-50';
      case 'updated': return 'text-indigo-600 bg-indigo-50';
      case 'published': return 'text-violet-600 bg-violet-50';
      case 'deleted': return 'text-rose-600 bg-rose-50';
      default: return 'text-slate-600 bg-slate-50';
    }
  };

  const relativeTime = (isoString: string) => {
    const diff = Date.now() - new Date(isoString).getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    if (hours < 1) return 'Just now';
    if (hours === 1) return '1 hour ago';
    if (hours < 24) return `${hours} hours ago`;
    const days = Math.floor(hours / 24);
    if (days === 1) return '1 day ago';
    return `${days} days ago`;
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Dashboard Overview"
        description="Monitor job advertisements, campaigns, and platform analytics"
        action={
          <Link to={ROUTES.ADMIN_JOB_NEW}>
            <Button>
              <Plus className="h-4 w-4" /> Add New Job
            </Button>
          </Link>
        }
      />
      {isLoading && (
        <Card className="p-6">
          <p role="status" className="text-sm text-slate-600">Loading dashboard data…</p>
        </Card>
      )}
      {loadError && (
        <Card className="flex items-center justify-between gap-4 p-6">
          <p role="alert" className="text-sm text-rose-700">
            Dashboard data could not be loaded. Check the backend connection and try again.
          </p>
          <Button type="button" variant="outline" onClick={() => setReloadKey((key) => key + 1)}>
            Retry
          </Button>
        </Card>
      )}

      {/* Statistics Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Jobs"
          value={stats?.jobs.total ?? '—'}
          icon={Briefcase}
          color="indigo"
        />
        <StatCard
          title="Active Companies"
          value={stats?.companies.total ?? '—'}
          icon={Building2}
          color="emerald"
        />
        <StatCard
          title="Job Views"
          value={stats?.jobs.totalViews.toLocaleString() ?? '—'}
          icon={Eye}
          color="amber"
        />
        <StatCard
          title="Apply Clicks"
          value={stats?.jobs.totalClicks.toLocaleString() ?? '—'}
          icon={MousePointerClick}
          color="violet"
        />
      </div>

      {/* Secondary Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500 uppercase font-medium">Published Jobs</p>
              <p className="text-xl font-bold text-slate-900 mt-1">{stats?.jobs.published ?? '—'}</p>
            </div>
            <CheckCircle className="h-5 w-5 text-emerald-500" />
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500 uppercase font-medium">Draft Jobs</p>
              <p className="text-xl font-bold text-slate-900 mt-1">{stats?.jobs.draft ?? '—'}</p>
            </div>
            <FileText className="h-5 w-5 text-amber-500" />
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500 uppercase font-medium">Active Campaigns</p>
              <p className="text-xl font-bold text-slate-900 mt-1">{stats?.campaigns.active ?? '—'}</p>
            </div>
            <Megaphone className="h-5 w-5 text-indigo-500" />
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500 uppercase font-medium">Active Ads</p>
              <p className="text-xl font-bold text-slate-900 mt-1">{stats?.advertisements.active ?? '—'}</p>
            </div>
            <Tag className="h-5 w-5 text-orange-500" />
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500 uppercase font-medium">Upcoming Walk-ins</p>
              <p className="text-xl font-bold text-slate-900 mt-1">{stats?.walkIns.upcoming ?? '—'}</p>
            </div>
            <Users className="h-5 w-5 text-sky-500" />
          </div>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Bar Chart */}
        <Card className="p-6">
          <h2 className="font-display text-lg font-semibold text-slate-900 mb-4">
            Weekly Apply Clicks
          </h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip />
                <Bar dataKey="applyClicks" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Line Chart */}
        <Card className="p-6">
          <h2 className="font-display text-lg font-semibold text-slate-900 mb-4">
            Weekly Job Views & Campaign Views
          </h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="jobViews" stroke="#4f46e5" strokeWidth={2} />
                <Line type="monotone" dataKey="campaigns" stroke="#f97316" strokeWidth={2} name="Campaign Views" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Recent Activity & Jobs */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Activity */}
        <Card className="p-6">
          <h2 className="font-display text-lg font-semibold text-slate-900 mb-4">
            Recent Activity
          </h2>
          <div className="space-y-4">
            {dashboard && activities.length === 0 && (
              <p className="text-sm text-slate-500">No admin activity has been recorded yet.</p>
            )}
            {activities.map((activity) => {
              const Icon = getActivityIcon(activity.type);
              return (
                <div key={activity.id} className="flex items-start gap-3">
                  <div className={`rounded-lg p-2 ${getActivityColor(activity.action)}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900">
                      {activity.action.charAt(0).toUpperCase() + activity.action.slice(1)} {activity.type}
                    </p>
                    <p className="text-sm text-slate-600 truncate">{activity.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{relativeTime(activity.timestamp)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Recent Jobs */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Recent Job Listings
            </h2>
            <Link to={ROUTES.ADMIN_JOBS} className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
              View All
            </Link>
          </div>
          <div className="space-y-3">
            {dashboard && recentJobs.length === 0 && (
              <p className="text-sm text-slate-500">No job listings have been added yet.</p>
            )}
            {recentJobs.map((job) => (
              <div key={job.id} className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 p-3 hover:bg-slate-50 transition-colors">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-900 truncate">{job.title}</p>
                  <p className="text-sm text-slate-500 truncate">{job.companyName} • {job.location}</p>
                </div>
                <AdminStatusBadge status={job.status} />
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="font-display text-lg font-semibold text-slate-900 mb-4">Quick Actions</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <QuickActionCard
            title="Add New Job"
            description="Post a new job advertisement"
            icon={Briefcase}
            to={ROUTES.ADMIN_JOB_NEW}
            color="indigo"
          />
          <QuickActionCard
            title="Add Company"
            description="Register a new company"
            icon={Building2}
            to={ROUTES.ADMIN_COMPANIES}
            color="emerald"
          />
          <QuickActionCard
            title="Create Campaign"
            description="Launch a recruitment campaign"
            icon={Megaphone}
            to={ROUTES.ADMIN_CAMPAIGNS}
            color="violet"
          />
          <QuickActionCard
            title="Add Internship"
            description="Post an internship opportunity"
            icon={GraduationCap}
            to={ROUTES.ADMIN_INTERNSHIPS}
            color="amber"
          />
          <QuickActionCard
            title="Add Walk-in"
            description="Schedule a walk-in interview"
            icon={Users}
            to={ROUTES.ADMIN_WALK_INS}
            color="sky"
          />
          <QuickActionCard
            title="New Advertisement"
            description="Create a promotional ad"
            icon={Tag}
            to={ROUTES.ADMIN_ADS}
            color="orange"
          />
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   MANAGE JOBS PAGE
══════════════════════════════════════════════════════════════════════════ */

export function AdminManageJobsPage() {
  const { categories } = useJobCategories();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [featuredFilter, setFeaturedFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [jobs, setJobs] = useState<ManagedJobAdvertisement[]>([]);
  const [totalJobs, setTotalJobs] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [jobSummary, setJobSummary] = useState({ total: 0, published: 0, draft: 0, featured: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [deleteJob, setDeleteJob] = useState<ManagedJobAdvertisement | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [updatingId, setUpdatingId] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const ITEMS_PER_PAGE = 10;

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError('');

    apiClient.get<{
      items: ManagedJobAdvertisement[];
      total: number;
      totalPages: number;
      summary: { total: number; published: number; draft: number; featured: number };
    }>('/admin/jobs', {
      params: {
        search,
        status: statusFilter,
        category: categoryFilter === 'all' ? undefined : categoryFilter,
        featured: featuredFilter === 'all' ? undefined : featuredFilter,
        page: currentPage,
        pageSize: ITEMS_PER_PAGE,
      },
    })
      .then(({ data }) => {
        if (!active) return;
        setJobs(data.items);
        setTotalJobs(data.total);
        setTotalPages(data.totalPages);
        setJobSummary(data.summary);
      })
      .catch((error: unknown) => {
        if (active) {
          console.error('Unable to load admin jobs.', error);
          setJobs([]);
          setTotalJobs(0);
          setTotalPages(0);
          setJobSummary({ total: 0, published: 0, draft: 0, featured: 0 });
          setLoadError('Unable to load jobs from the backend. Check the connection and retry.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, statusFilter, categoryFilter, featuredFilter, currentPage, reloadKey]);

  const updateJobStatus = async (job: ManagedJobAdvertisement) => {
    const nextStatus: PublicationStatus = job.status === 'published' ? 'draft' : 'published';
    setUpdatingId(job.id);
    try {
      const { data } = await apiClient.patch<{ item: ManagedJobAdvertisement }>(
        `/admin/jobs/${encodeURIComponent(job.id)}`,
        { status: nextStatus },
      );
      setJobs((current) => current.map((item) => item.id === job.id ? data.item : item));
      setReloadKey((key) => key + 1);
      toast.success(nextStatus === 'published' ? 'Job published.' : 'Job moved to draft.');
    } catch (error: unknown) {
      console.error('Unable to change job publication status.', error);
      toast.error('The job status could not be updated. Please try again.');
    } finally {
      setUpdatingId('');
    }
  };

  const toggleFeatured = async (job: ManagedJobAdvertisement) => {
    const isFeatured = !job.isFeatured;
    setUpdatingId(job.id);
    try {
      const { data } = await apiClient.patch<{ item: ManagedJobAdvertisement }>(
        `/admin/jobs/${encodeURIComponent(job.id)}`,
        { isFeatured },
      );
      setJobs((current) => current.map((item) => item.id === job.id ? data.item : item));
      setReloadKey((key) => key + 1);
      toast.success(isFeatured ? 'Job marked as featured.' : 'Featured status removed.');
    } catch (error: unknown) {
      console.error('Unable to update featured job status.', error);
      toast.error('Featured status could not be updated. Please try again.');
    } finally {
      setUpdatingId('');
    }
  };

  const confirmDelete = async () => {
    if (!deleteJob) return;
    setIsDeleting(true);
    try {
      await apiClient.delete(`/admin/jobs/${encodeURIComponent(deleteJob.id)}`);
      setJobs((current) => current.filter((job) => job.id !== deleteJob.id));
      setTotalJobs((current) => Math.max(0, current - 1));
      setJobSummary((current) => ({ ...current, total: Math.max(0, current.total - 1) }));
      if (jobs.length === 1 && currentPage > 1) {
        setCurrentPage((page) => page - 1);
      }
      setReloadKey((key) => key + 1);
      toast.success('Job advertisement deleted.');
      setDeleteJob(null);
    } catch (error: unknown) {
      console.error('Unable to delete job advertisement.', error);
      toast.error('The job could not be deleted. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  const columns = [
    {
      key: 'title',
      header: 'Job Title',
      render: (job: ManagedJobAdvertisement) => (
        <div className="flex items-center gap-3">
          <img src={job.companyLogo} alt={job.companyName} className="h-8 w-8 rounded-lg border border-slate-100" />
          <div className="min-w-0">
            <p className="font-medium text-slate-900 truncate">{job.title}</p>
            <p className="text-xs text-slate-500 truncate">{job.companyName}</p>
          </div>
        </div>
      ),
    },
    { key: 'location', header: 'Location', render: (job: ManagedJobAdvertisement) => <span className="text-slate-600">{job.location}</span> },
    { key: 'category', header: 'Category', render: (job: ManagedJobAdvertisement) => <span className="text-slate-600">{job.category}</span> },
    {
      key: 'featured',
      header: 'Featured',
      render: (job: ManagedJobAdvertisement) => (
        <button
          type="button"
          disabled={updatingId === job.id}
          onClick={() => toggleFeatured(job)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
            job.isFeatured
              ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
              : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
          }`}
        >
          <Star className={`h-3.5 w-3.5 ${job.isFeatured ? 'fill-current' : ''}`} />
          {job.isFeatured ? 'Featured' : 'Standard'}
        </button>
      ),
    },
    { key: 'status', header: 'Status', render: (job: ManagedJobAdvertisement) => <AdminStatusBadge status={job.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (job: ManagedJobAdvertisement) => (
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={updatingId === job.id}
            onClick={() => updateJobStatus(job)}
            className="rounded-lg px-2 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            {job.status === 'published' ? 'Unpublish' : 'Publish'}
          </button>
          <Link to={`/admin/jobs/${job.id}/edit`} className="text-indigo-600 hover:text-indigo-700 font-medium text-sm">
            Edit
          </Link>
          <Link to={`/jobs/${job.slug}`} target="_blank" rel="noopener noreferrer" className="text-slate-600 hover:text-slate-900">
            <ExternalLink className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => setDeleteJob(job)}
            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700"
            aria-label={`Delete ${job.title}`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Manage Jobs"
        description={`${totalJobs} job advertisements`}
        action={
          <Link to={ROUTES.ADMIN_JOB_NEW}>
            <Button size="sm">
              <Plus className="h-4 w-4" /> Add New Job
            </Button>
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Jobs" value={jobSummary.total} icon={Briefcase} color="indigo" />
        <StatCard
          title="Published"
          value={jobSummary.published}
          icon={CheckCircle}
          color="emerald"
        />
        <StatCard
          title="Draft"
          value={jobSummary.draft}
          icon={FileText}
          color="amber"
        />
        <StatCard
          title="Featured"
          value={jobSummary.featured}
          icon={Star}
          color="violet"
        />
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <SearchBar
            value={search}
            onChange={(value) => { setSearch(value); setCurrentPage(1); }}
            placeholder="Search jobs by title, company, or location..."
            className="flex-1"
          />
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
            className="h-10 rounded-xl border border-slate-200 px-4 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="expired">Expired</option>
            <option value="archived">Archived</option>
          </select>
          <select
            value={categoryFilter}
            onChange={(event) => { setCategoryFilter(event.target.value); setCurrentPage(1); }}
            className="h-10 rounded-xl border border-slate-200 px-4 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          >
            <option value="all">All Categories</option>
            {categories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
          <select
            value={featuredFilter}
            onChange={(event) => { setFeaturedFilter(event.target.value); setCurrentPage(1); }}
            className="h-10 rounded-xl border border-slate-200 px-4 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          >
            <option value="all">All Listings</option>
            <option value="featured">Featured Only</option>
            <option value="standard">Standard Only</option>
          </select>
        </div>
      </Card>

      {/* Table */}
      {isLoading ? (
        <Card className="flex items-center justify-center py-12">
          <p className="text-sm text-slate-500">Loading jobs...</p>
        </Card>
      ) : loadError ? (
        <Card className="flex items-center justify-between gap-4 p-6">
          <p role="alert" className="text-sm text-rose-700">{loadError}</p>
          <Button type="button" variant="outline" onClick={() => setReloadKey((key) => key + 1)}>
            Retry
          </Button>
        </Card>
      ) : (
        <DataTable
          data={jobs}
          columns={columns}
          keyExtractor={(job) => job.id}
          emptyMessage="No jobs found"
        />
      )}

      {/* Pagination */}
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />

      <Modal
        isOpen={Boolean(deleteJob)}
        onClose={() => setDeleteJob(null)}
        title="Delete job advertisement?"
        subtitle={deleteJob ? deleteJob.title : undefined}
        maxWidth="max-w-md"
      >
        <p className="text-sm leading-6 text-slate-600">
          This will remove the listing from the admin dashboard and public job board.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => setDeleteJob(null)} disabled={isDeleting}>
            Cancel
          </Button>
          <Button type="button" variant="danger" onClick={confirmDelete} loading={isDeleting}>
            Delete job
          </Button>
        </div>
      </Modal>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   MANAGE COMPANIES PAGE
══════════════════════════════════════════════════════════════════════════ */

export function AdminManageCompaniesPage() {
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [companyModalOpen, setCompanyModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [deletingCompany, setDeletingCompany] = useState<Company | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [formError, setFormError] = useState('');
  const [companyForm, setCompanyForm] = useState({
    name: '',
    contactEmail: '',
    industry: '',
    headquarters: '',
    website: '',
    size: '',
    foundedYear: new Date().getFullYear(),
    description: '',
    logo: '',
    isVerified: false,
  });
  const ITEMS_PER_PAGE = 10;

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError('');

    apiClient.get<{ items: Company[] }>('/admin/companies')
      .then(({ data }) => {
        if (active) setCompanies(data.items);
      })
      .catch((error: unknown) => {
        console.error('Unable to load admin companies.', error);
        if (active) {
          setCompanies([]);
          setLoadError('Unable to load companies from the backend. Check the connection and retry.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const openCompanyModal = (company?: Company) => {
    setEditingCompany(company ?? null);
    setCompanyForm({
      name: company?.name ?? '',
      contactEmail: company?.contactEmail ?? '',
      industry: company?.industry ?? '',
      headquarters: company?.headquarters ?? '',
      website: company?.website ?? '',
      size: company?.size ?? '',
      foundedYear: company?.foundedYear ?? new Date().getFullYear(),
      description: company?.description ?? '',
      logo: company?.logo ?? '',
      isVerified: company?.isVerified ?? false,
    });
    setFormError('');
    setCompanyModalOpen(true);
  };

  const saveCompany = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!companyForm.name.trim()) return;
    setIsSaving(true);
    setFormError('');
    try {
      const { data } = editingCompany
        ? await apiClient.patch<{ item: Company }>(
          `/admin/companies/${encodeURIComponent(editingCompany.id)}`,
          companyForm,
        )
        : await apiClient.post<{ item: Company }>('/admin/companies', companyForm);

      setCompanies((current) => editingCompany
        ? current.map((company) => company.id === editingCompany.id ? data.item : company)
        : [...current, data.item]);
      setReloadKey((key) => key + 1);
      toast.success(editingCompany ? 'Company updated.' : 'Company created.');
      setCompanyModalOpen(false);
    } catch (error: unknown) {
      console.error('Unable to save company.', error);
      const message = 'The company could not be saved. Check the fields and try again.';
      setFormError(message);
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDeleteCompany = async () => {
    if (!deletingCompany) return;
    setIsDeleting(true);
    try {
      await apiClient.delete(`/admin/companies/${encodeURIComponent(deletingCompany.id)}`);
      setCompanies((current) => current.filter((company) => company.id !== deletingCompany.id));
      setReloadKey((key) => key + 1);
      setDeletingCompany(null);
      toast.success('Company deleted.');
    } catch (error: unknown) {
      console.error('Unable to delete company.', error);
      toast.error('The company could not be deleted. It may have associated listings.');
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredCompanies = useMemo(() => {
    if (!search) return companies;
    const q = search.toLowerCase();
    return companies.filter(c =>
      c.name.toLowerCase().includes(q) ||
      c.industry.toLowerCase().includes(q) ||
      c.headquarters.toLowerCase().includes(q)
    );
  }, [search, companies]);

  const totalPages = Math.ceil(filteredCompanies.length / ITEMS_PER_PAGE);
  const paginatedCompanies = filteredCompanies.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const columns = [
    {
      key: 'name',
      header: 'Company Name',
      render: (company: Company) => (
        <div className="flex items-center gap-3">
          <img src={company.logo} alt={company.name} className="h-10 w-10 rounded-xl border border-slate-100" />
          <div className="min-w-0">
            <p className="font-medium text-slate-900 truncate">{company.name}</p>
            {company.isVerified && (
              <span className="inline-flex items-center gap-1 text-xs text-emerald-600">
                <CheckCircle className="h-3 w-3" /> Verified
              </span>
            )}
          </div>
        </div>
      ),
    },
    { key: 'industry', header: 'Industry', render: (c: Company) => <span className="text-slate-600">{c.industry}</span> },
    { key: 'contactEmail', header: 'Application Email', render: (c: Company) => <span className="text-slate-600">{c.contactEmail || 'Not set'}</span> },
    { key: 'headquarters', header: 'Location', render: (c: Company) => <span className="text-slate-600">{c.headquarters}</span> },
    { key: 'size', header: 'Size', render: (c: Company) => <span className="text-slate-600">{c.size}</span> },
    { key: 'activeJobsCount', header: 'Active Jobs', render: (c: Company) => <span className="font-semibold text-indigo-700">{c.activeJobsCount}</span> },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (c: Company) => (
        <div className="flex items-center justify-end gap-2">
          <button type="button" onClick={() => openCompanyModal(c)} className="text-indigo-600 hover:text-indigo-700 font-medium text-sm">Edit</button>
          <button type="button" onClick={() => setDeletingCompany(c)} aria-label={`Delete ${c.name}`} className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700">
            <Trash2 className="h-4 w-4" />
          </button>
          <Link to={`/companies/${c.slug}`} target="_blank" rel="noopener noreferrer" className="text-slate-600 hover:text-slate-900">
            <ExternalLink className="h-4 w-4" />
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Manage Companies"
        description={`${filteredCompanies.length} registered companies`}
        action={
          <Button size="sm" onClick={() => openCompanyModal()}>
            <Plus className="h-4 w-4" /> Add New Company
          </Button>
        }
      />

      <Card className="p-4">
        <SearchBar
          value={search}
          onChange={(v) => { setSearch(v); setCurrentPage(1); }}
          placeholder="Search companies by name, industry, or location..."
        />
      </Card>

      <DataTable
        data={paginatedCompanies}
        columns={columns}
        keyExtractor={(c) => c.id}
        emptyMessage="No companies found"
      />
      {isLoading && <p className="text-sm text-slate-500">Loading companies...</p>}
      {loadError && (
        <div role="alert" className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <span>{loadError}</span>
          <Button size="sm" variant="outline" onClick={() => setReloadKey((key) => key + 1)}>Retry</Button>
        </div>
      )}

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />
      <Modal
        isOpen={companyModalOpen}
        onClose={() => setCompanyModalOpen(false)}
        title={editingCompany ? 'Edit Company' : 'Add New Company'}
        subtitle="Manage the employer profile shown on the public website."
        maxWidth="max-w-xl"
      >
        <form onSubmit={saveCompany} className="space-y-4">
          {formError && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{formError}</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Company name
              <input required value={companyForm.name} onChange={(event) => setCompanyForm((current) => ({ ...current, name: event.target.value }))} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5" />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Application notification email
              <input type="email" maxLength={254} value={companyForm.contactEmail} onChange={(event) => setCompanyForm((current) => ({ ...current, contactEmail: event.target.value }))} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5" />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Industry
              <input required value={companyForm.industry} onChange={(event) => setCompanyForm((current) => ({ ...current, industry: event.target.value }))} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5" />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Headquarters
              <input required value={companyForm.headquarters} onChange={(event) => setCompanyForm((current) => ({ ...current, headquarters: event.target.value }))} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5" />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Website
              <input type="url" value={companyForm.website} onChange={(event) => setCompanyForm((current) => ({ ...current, website: event.target.value }))} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5" />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Company size
              <input value={companyForm.size} onChange={(event) => setCompanyForm((current) => ({ ...current, size: event.target.value }))} placeholder="e.g. 50-200 employees" className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5" />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Founded year
              <input type="number" min="1800" max={new Date().getFullYear()} value={companyForm.foundedYear} onChange={(event) => setCompanyForm((current) => ({ ...current, foundedYear: Number(event.target.value) }))} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5" />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700 sm:col-span-2">
              Logo image URL
              <input type="url" value={companyForm.logo} onChange={(event) => setCompanyForm((current) => ({ ...current, logo: event.target.value }))} placeholder="https://" className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5" />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700 sm:col-span-2">
              Company description
              <textarea rows={4} value={companyForm.description} onChange={(event) => setCompanyForm((current) => ({ ...current, description: event.target.value }))} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5" />
            </label>
            <label className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-sm sm:col-span-2">
              <span><strong className="block text-slate-900">Verified company</strong><span className="text-slate-500">Display the verified status on the public company profile</span></span>
              <input type="checkbox" checked={companyForm.isVerified} onChange={(event) => setCompanyForm((current) => ({ ...current, isVerified: event.target.checked }))} />
            </label>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setCompanyModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={isSaving}>{isSaving ? 'Saving...' : editingCompany ? 'Save changes' : 'Create company'}</Button>
          </div>
        </form>
      </Modal>
      <Modal
        isOpen={Boolean(deletingCompany)}
        onClose={() => setDeletingCompany(null)}
        title="Delete company?"
        subtitle={deletingCompany?.name}
        maxWidth="max-w-md"
      >
        <p className="text-sm text-slate-600">Companies with existing job, internship, campaign, or other listings cannot be deleted. Their related listings will never be removed automatically.</p>
        <div className="mt-6 flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => setDeletingCompany(null)}>Cancel</Button>
          <Button type="button" variant="danger" disabled={isDeleting} onClick={confirmDeleteCompany}>{isDeleting ? 'Deleting...' : 'Delete company'}</Button>
        </div>
      </Modal>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   OTHER MANAGEMENT PAGES (Internships, Walk-ins, Campaigns, Ads, etc.)
══════════════════════════════════════════════════════════════════════════ */

interface AdminContentItem {
  id: string;
  slug: string;
  title: string;
  status: PublicationStatus;
  companyId?: string;
  companyLogo?: string;
  companyName?: string;
  organizationName?: string;
  location?: string;
  city?: string;
  stipend?: string;
  interviewDate?: string;
  startDate?: string;
  driveDate?: string;
  rolesCount?: number;
  numberOfOpenings?: number;
  viewCount?: number;
  clickCount?: number;
  isFeatured?: boolean;
  description?: string;
  officialApplicationUrl?: string;
  officialNotificationUrl?: string;
  officialRegistrationUrl?: string;
  externalUrl?: string;
}

function readStoredRecords<T>(key: string, fallback: T[]): T[] {
  try {
    const stored = localStorage.getItem(key);
    if (!stored) return fallback;
    const parsed: unknown = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed as T[] : fallback;
  } catch (error) {
    console.error(`Unable to read admin records from "${key}".`, error);
    return fallback;
  }
}

function getAdminSaveErrorMessage(error: unknown, fallback: string): string {
  if (!isAxiosError<{ error?: unknown; details?: unknown }>(error)) return fallback;

  const body = error.response?.data;
  if (!body) return fallback;

  const message = typeof body.error === 'string' ? body.error : fallback;
  if (!Array.isArray(body.details)) return message;

  const details = body.details.flatMap((issue: unknown): string[] => {
    if (
      typeof issue !== 'object'
      || issue === null
      || !('message' in issue)
      || typeof issue.message !== 'string'
    ) return [];

    const path = 'path' in issue && Array.isArray(issue.path)
      ? issue.path.map((part: unknown) => String(part)).join('.')
      : '';
    return [path ? `${path}: ${issue.message}` : issue.message];
  });

  return details.length > 0 ? `${message} ${details.join('; ')}` : message;
}

function AdminContentList<T extends AdminContentItem>({
  title,
  description,
  createLabel,
  items,
  publicRoute,
  apiEndpoint,
  defaultStatus = 'draft',
}: {
  title: string;
  description: string;
  createLabel: string;
  items: T[];
  publicRoute: string;
  apiEndpoint?: string;
  defaultStatus?: PublicationStatus;
}) {
  const { categories: jobCategories } = useJobCategories();
  const usesCompanyOptions = Boolean(apiEndpoint && items.some((item) => item.companyId !== undefined));
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const storageKey = `digital_ads_admin_${title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
  const [records, setRecords] = useState<T[]>(() =>
    apiEndpoint ? [] : readStoredRecords(storageKey, items)
  );
  const [isLoading, setIsLoading] = useState(Boolean(apiEndpoint));
  const [loadError, setLoadError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [companyOptions, setCompanyOptions] = useState<Pick<Company, 'id' | 'name' | 'logo'>[]>(() =>
    usesCompanyOptions
      ? []
      : readStoredRecords<Company>('digital_ads_admin_companies', [...MOCK_COMPANIES])
        .map(({ id, name, logo }) => ({ id, name, logo }))
  );
  const [companyOptionsError, setCompanyOptionsError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<T | null>(null);
  const [deletingItem, setDeletingItem] = useState<T | null>(null);
  const [formValues, setFormValues] = useState<Record<string, unknown>>({});
  const [formError, setFormError] = useState('');
  const pageSize = 8;

  useEffect(() => {
    if (apiEndpoint) return;
    localStorage.setItem(storageKey, JSON.stringify(records));
  }, [apiEndpoint, records, storageKey]);

  useEffect(() => {
    if (!apiEndpoint) return;
    let active = true;
    setIsLoading(true);
    setLoadError('');
    apiClient.get<{ items: T[] }>(apiEndpoint)
      .then(({ data }) => {
        if (active) setRecords(data.items);
      })
      .catch((error: unknown) => {
        console.error(`Unable to load ${title.toLowerCase()}.`, error);
        if (active) {
          setRecords([]);
          setLoadError(`Unable to load ${title.toLowerCase()} from the backend. Check the connection and retry.`);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiEndpoint, reloadKey, title]);

  useEffect(() => {
    if (!usesCompanyOptions) return;
    let active = true;
    setCompanyOptionsError('');
    apiClient.get<{ items: Pick<Company, 'id' | 'name' | 'logo'>[] }>('/admin/companies/options')
      .then(({ data }) => {
        if (active) setCompanyOptions(data.items);
      })
      .catch((error: unknown) => {
        console.error('Unable to load company options for managed content.', error);
        if (active) {
          setCompanyOptions([]);
          setCompanyOptionsError('Company options could not be loaded. Check the backend connection and retry.');
        }
      });
    return () => {
      active = false;
    };
  }, [usesCompanyOptions]);

  const filtered = useMemo(() => records.filter((item) => {
    const q = search.toLowerCase();
    const matchesSearch = !q || [
      item.title,
      item.companyName,
      item.organizationName,
      item.location,
      item.city,
    ].some((value) => value?.toLowerCase().includes(q));
    return matchesSearch && (statusFilter === 'all' || item.status === statusFilter);
  }), [records, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const toggleStatus = async (item: T) => {
    const id = item.id;
    const status = item.status === 'published' ? 'draft' : 'published';
    if (apiEndpoint) {
      try {
        const { data } = await apiClient.patch<{ item: T }>(
          `${apiEndpoint}/${encodeURIComponent(id)}`,
          { status },
        );
        setRecords((current) => current.map((record) => record.id === id ? data.item : record));
        toast.success(status === 'published' ? 'Listing published.' : 'Listing unpublished.');
      } catch (error: unknown) {
        console.error(`Unable to update ${title.toLowerCase()} status.`, error);
        toast.error('The listing status could not be updated. Please try again.');
      }
      return;
    }
    setRecords((current) => current.map((item) => item.id === id
      ? { ...item, status }
      : item
    ));
  };

  const prepareNewRecord = () => {
    const template = items[0];
    if (!template) {
      toast.error('Cannot create a record without a template. Please add an initial record first.');
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const deadline = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const data: Record<string, unknown> = Object.assign(Object.create(null) as Record<string, unknown>, template);
    for (const [key, value] of Object.entries(data)) {
      const lowerKey = key.toLowerCase();
      if (key === 'id') continue;
      if (key === 'status') data[key] = defaultStatus;
      else if (key === 'isFeatured' || key === 'isActive' || key === 'isVerified') data[key] = false;
      else if (Array.isArray(value)) data[key] = [];
      else if (typeof value === 'number') data[key] = 0;
      else if (typeof value === 'boolean') data[key] = false;
      else if (lowerKey.includes('date')) {
        data[key] = ['applicationdeadline', 'enddate', 'expirydate', 'lastdatetoattend'].includes(lowerKey) ? deadline : today;
      } else if (['employmenttype', 'workmode', 'recruitmentmode', 'campaignstatus', 'category', 'placement'].includes(lowerKey)) {
        data[key] = value;
      } else if (['viewcount', 'clickcount', 'externalclickcount', 'externalapplyclickcount'].includes(lowerKey)) {
        data[key] = 0;
      } else {
        data[key] = '';
      }
    }
    data.id = `${title.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`;
    data.slug = '';
    data.title = '';
    setFormValues(data);
    setFormError('');
    setEditingItem(null);
    setCreateModalOpen(true);
  };

  const openEdit = (item: T) => {
    setEditingItem(item);
    setFormValues({ ...(item as unknown as Record<string, unknown>) });
    setFormError('');
  };

  const updateFormField = (field: string, value: unknown) => {
    setFormValues((current) => {
      const next = { ...current, [field]: value };
      if (field === 'title' && !editingItem) {
        next.slug = String(value).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        if ('bannerImage' in next) next.bannerImage = `https://placehold.co/1200x400/4f46e5/ffffff?text=${encodeURIComponent(String(value))}`;
        if ('thumbnailImage' in next) next.thumbnailImage = `https://placehold.co/600x340/4f46e5/ffffff?text=${encodeURIComponent(String(value))}`;
      }
      if (field === 'companyId') {
        const company = companyOptions.find((item) => item.id === value);
        if (company) {
          next.companyName = company.name;
          next.companyLogo = company.logo;
        }
      }
      return next;
    });
  };

  const submitRecord = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const titleValue = String(formValues.title ?? '').trim();
    if (!titleValue) {
      setFormError('Title is required.');
      return;
    }
    const values = {
      ...formValues,
      title: titleValue,
      slug: String(formValues.slug || titleValue).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''),
    } as unknown as T;
    if (apiEndpoint) {
      setIsSaving(true);
      try {
        const { data } = editingItem
          ? await apiClient.patch<{ item: T }>(
            `${apiEndpoint}/${encodeURIComponent(editingItem.id)}`,
            values,
          )
          : await apiClient.post<{ item: T }>(apiEndpoint, values);
        setRecords((current) => editingItem
          ? current.map((item) => item.id === editingItem.id ? data.item : item)
          : [data.item, ...current]);
        setEditingItem(null);
        setCreateModalOpen(false);
        setReloadKey((key) => key + 1);
        toast.success(editingItem ? 'Listing updated.' : `${createLabel.replace(/^(Add|Create)\s*/i, '')} created.`);
      } catch (error: unknown) {
        console.error(`Unable to save ${title.toLowerCase()}.`, error);
        setFormError(getAdminSaveErrorMessage(
          error,
          'The listing could not be saved. Check its fields and try again.',
        ));
        return;
      } finally {
        setIsSaving(false);
      }
    } else if (editingItem) {
      setRecords((current) => current.map((item) => item.id === editingItem.id ? values : item));
      setEditingItem(null);
      toast.success('Listing updated.');
    } else {
      setRecords((current) => [values, ...current]);
      setCreateModalOpen(false);
      toast.success(`${createLabel.replace(/^(Add|Create)\s*/i, '')} created.`);
    }
    setFormError('');
  };

  const confirmDelete = async () => {
    if (!deletingItem) return;
    if (apiEndpoint) {
      setIsDeleting(true);
      try {
        await apiClient.delete(`${apiEndpoint}/${encodeURIComponent(deletingItem.id)}`);
        setRecords((current) => current.filter((item) => item.id !== deletingItem.id));
        setDeletingItem(null);
        toast.success('Listing deleted.');
      } catch (error: unknown) {
        console.error(`Unable to delete ${title.toLowerCase()}.`, error);
        toast.error('The listing could not be deleted. Please try again.');
      } finally {
        setIsDeleting(false);
      }
      return;
    }
    setRecords((current) => current.filter((item) => item.id !== deletingItem.id));
    setDeletingItem(null);
    toast.success('Listing deleted.');
  };

  const statusOptions: PublicationStatus[] = ['draft', 'published', 'expired', 'archived'];
  const choiceOptions: Record<string, string[]> = {
    employmentType: ['Full-time', 'Part-time', 'Contract', 'Internship', 'Temporary'],
    workMode: ['On-site', 'Remote', 'Hybrid'],
    recruitmentMode: ['Online', 'Walk-in', 'Hybrid'],
    campaignStatus: ['upcoming', 'active', 'completed'],
    placement: ['hero-banner', 'sidebar', 'feed-inline'],
  };
  const hiddenFields = new Set([
    'id',
    'companyLogo',
    'viewCount',
    'clickCount',
    'externalClickCount',
    'externalApplyClickCount',
  ]);
  const renderFormFields = () => Object.entries(formValues)
    .filter(([key]) => !hiddenFields.has(key) && !(apiEndpoint && key === 'companyName'))
    .map(([key, value]) => {
      const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, (first) => first.toUpperCase());
      const inputClass = 'w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100';
      const required = ['title', 'slug', 'companyId', 'organizationName'].includes(key)
        || (!apiEndpoint && key === 'companyName');
      let control;

      if (key === 'companyId') {
        control = (
          <>
            <select required value={String(value ?? '')} onChange={(event) => updateFormField(key, event.target.value)} className={inputClass}>
              <option value="">Select a company</option>
              {companyOptions.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}
            </select>
            {usesCompanyOptions && companyOptions.length === 0 && !companyOptionsError && (
              <span className="block text-xs font-normal text-amber-700">
                No companies found. <Link to={ROUTES.ADMIN_COMPANIES} className="font-semibold underline">Add a company</Link> before creating this listing.
              </span>
            )}
          </>
        );
      } else if (key === 'status') {
        control = (
          <select value={String(value ?? 'draft')} onChange={(event) => updateFormField(key, event.target.value)} className={inputClass}>
            {statusOptions.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
        );
      } else if (typeof value === 'boolean') {
        control = <input type="checkbox" checked={value} onChange={(event) => updateFormField(key, event.target.checked)} className="h-4 w-4 rounded border-slate-300 text-indigo-600" />;
      } else if (Array.isArray(value)) {
        control = (
          <textarea
            rows={Math.min(Math.max(value.length + 2, 3), 7)}
            value={value.join('\n')}
            onChange={(event) => updateFormField(key, event.target.value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean))}
            placeholder="One item per line"
            className={inputClass}
          />
        );
      } else if (key === 'category' && typeof value === 'string') {
        const categories = Array.from(new Set([value, ...jobCategories].filter(Boolean)));
        control = (
          <select value={value} onChange={(event) => updateFormField(key, event.target.value)} className={inputClass}>
            {categories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
        );
      } else if (key in choiceOptions) {
        control = (
          <select value={String(value ?? '')} onChange={(event) => updateFormField(key, event.target.value)} className={inputClass}>
            {choiceOptions[key].map((choice) => <option key={choice} value={choice}>{choice}</option>)}
          </select>
        );
      } else if (typeof value === 'number') {
        control = <input type="number" min="0" value={value} onChange={(event) => updateFormField(key, Number(event.target.value))} className={inputClass} />;
      } else if (key.toLowerCase().includes('date')) {
        control = <input type="date" required={required} value={String(value ?? '').slice(0, 10)} onChange={(event) => updateFormField(key, event.target.value)} className={inputClass} />;
      } else if (
        key.toLowerCase().includes('url')
        || key.toLowerCase().includes('website')
        || key.toLowerCase().includes('image')
      ) {
        control = <input type="url" required={required} value={String(value ?? '')} onChange={(event) => updateFormField(key, event.target.value)} placeholder="https://" className={inputClass} />;
      } else if (/(description|process|responsibilit|qualification|eligib|subtitle|venue|benefit|skill|document)/i.test(key)) {
        control = <textarea rows={4} required={required} value={String(value ?? '')} onChange={(event) => updateFormField(key, event.target.value)} className={inputClass} />;
      } else {
        control = <input required={required} value={String(value ?? '')} onChange={(event) => updateFormField(key, event.target.value)} className={inputClass} />;
      }

      return (
        <label key={key} className={`space-y-1.5 text-sm font-medium text-slate-700 ${typeof value === 'boolean' ? 'flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3' : ''}`}>
          <span>{label}</span>
          {control}
        </label>
      );
    });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={title}
        description={`${records.length} records — ${description}`}
        action={<Button size="sm" onClick={prepareNewRecord}><Plus className="h-4 w-4" /> {createLabel}</Button>}
      />
      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <SearchBar
            value={search}
            onChange={(value) => { setSearch(value); setCurrentPage(1); }}
            placeholder={`Search ${title.toLowerCase()}...`}
            className="flex-1"
          />
          <select
            value={statusFilter}
            onChange={(event) => { setStatusFilter(event.target.value); setCurrentPage(1); }}
            className="h-10 rounded-xl border border-slate-200 px-4 text-sm"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="expired">Expired</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </Card>
      <DataTable
        data={paginated}
        keyExtractor={(item) => item.id}
        emptyMessage={`No ${title.toLowerCase()} found`}
        columns={[
          { key: 'title', header: 'Listing', render: (item) => (
            <div className="min-w-56">
              <p className="font-medium text-slate-900">{item.title}</p>
              <p className="mt-0.5 text-xs text-slate-500">
                {item.companyName || item.organizationName || item.location || item.city || 'Digital Ads'}
              </p>
            </div>
          )},
          { key: 'detail', header: 'Details', render: (item) => (
            <span className="text-slate-600">
              {item.location || item.city || item.stipend || item.interviewDate || item.startDate || item.driveDate || '—'}
            </span>
          )},
          { key: 'featured', header: 'Featured', render: (item) => (
            <Badge variant={item.isFeatured ? 'brand' : 'outline'}>
              {item.isFeatured ? 'Featured' : 'Standard'}
            </Badge>
          )},
          { key: 'status', header: 'Status', render: (item) => <AdminStatusBadge status={item.status} /> },
          { key: 'actions', header: 'Actions', className: 'text-right', render: (item) => (
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => void toggleStatus(item)}
                className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
              >
                {item.status === 'published' ? 'Unpublish' : 'Publish'}
              </button>
              <button
                type="button"
                onClick={() => openEdit(item)}
                className="text-sm font-medium text-slate-600 hover:text-indigo-700"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setDeletingItem(item)}
                aria-label={`Delete ${item.title}`}
                className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <Link to={`${publicRoute}/${item.slug}`} target="_blank" rel="noopener noreferrer" aria-label={`View ${item.title}`}>
                <ExternalLink className="h-4 w-4 text-slate-500 hover:text-slate-900" />
              </Link>
            </div>
          )},
        ]}
      />
      {companyOptionsError && (
        <div role="alert" className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <span>{companyOptionsError}</span>
          <Button size="sm" variant="outline" onClick={() => {
            setCompanyOptionsError('');
            apiClient.get<{ items: Pick<Company, 'id' | 'name' | 'logo'>[] }>('/admin/companies/options')
              .then(({ data }) => setCompanyOptions(data.items))
              .catch((error: unknown) => {
                console.error('Unable to reload campaign company options.', error);
                setCompanyOptionsError('Company options could not be loaded. Check the backend connection and retry.');
              });
          }}>Retry</Button>
        </div>
      )}
      {isLoading && <p className="text-sm text-slate-500">Loading listings...</p>}
      {loadError && (
        <div role="alert" className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <span>{loadError}</span>
          <Button size="sm" variant="outline" onClick={() => setReloadKey((key) => key + 1)}>Retry</Button>
        </div>
      )}
      <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
      <Modal
        isOpen={createModalOpen || Boolean(editingItem)}
        onClose={() => { setCreateModalOpen(false); setEditingItem(null); setFormError(''); }}
        title={editingItem ? `Edit ${title.replace(/^Manage\s+/i, '').replace(/s$/, '')}` : createLabel}
        subtitle="Complete the listing details before saving. Drafts remain hidden from public listings."
        maxWidth="max-w-3xl"
      >
        <form onSubmit={submitRecord} className="space-y-5">
          {formError && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{formError}</p>}
          <div className="grid max-h-[65vh] gap-4 overflow-y-auto pr-1 sm:grid-cols-2">
            {renderFormFields()}
          </div>
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <Button type="button" variant="outline" onClick={() => { setCreateModalOpen(false); setEditingItem(null); }}>Cancel</Button>
            <Button type="submit" disabled={isSaving}>{isSaving ? 'Saving...' : editingItem ? 'Save changes' : createLabel}</Button>
          </div>
        </form>
      </Modal>
      <Modal
        isOpen={Boolean(deletingItem)}
        onClose={() => setDeletingItem(null)}
        title="Delete this listing?"
        subtitle={deletingItem?.title}
        maxWidth="max-w-md"
      >
        <p className="text-sm text-slate-600">This removes the listing from this admin module. This action cannot be undone.</p>
        <div className="mt-6 flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => setDeletingItem(null)}>Cancel</Button>
          <Button type="button" variant="danger" disabled={isDeleting} onClick={confirmDelete}>{isDeleting ? 'Deleting...' : 'Delete listing'}</Button>
        </div>
      </Modal>
    </div>
  );
}

export function AdminManageInternshipsPage() {
  return <AdminContentList
    title="Manage Internships"
    description="Publish and maintain internship opportunities"
    createLabel="Add Internship"
    items={MOCK_INTERNSHIPS}
    publicRoute="/internships"
    apiEndpoint="/admin/internships"
  />;
}

export function AdminManageWalkInsPage() {
  return <AdminContentList
    title="Manage Walk-in Interviews"
    description="Schedule and update walk-in interview events"
    createLabel="Add Walk-in"
    items={MOCK_WALK_INS.map((walkIn) => ({
      ...walkIn,
      salaryRange: walkIn.salaryRange ?? '',
      description: walkIn.description ?? '',
      postedDate: walkIn.postedDate ?? '',
      lastDateToAttend: walkIn.lastDateToAttend ?? '',
      category: walkIn.category ?? '',
      documentsRequired: walkIn.documentsRequired ?? [],
      interviewProcess: walkIn.interviewProcess ?? '',
    }))}
    publicRoute="/walk-in-interviews"
    apiEndpoint="/admin/walk-ins"
  />;
}

export function AdminManageCampaignsPage() {
  return <AdminContentList
    title="Manage Recruitment Campaigns"
    description="Coordinate hiring campaigns and featured opportunities"
    createLabel="Create Campaign"
    items={MOCK_CAMPAIGNS}
    publicRoute="/recruitment-campaigns"
    apiEndpoint="/admin/campaigns"
  />;
}

export function AdminManageAdvertisementsPage() {
  const [placementFilter, setPlacementFilter] = useState('all');
  const [advertisements, setAdvertisements] = useState<PromotionalAd[]>([]);
  const [isAdsLoading, setIsAdsLoading] = useState(true);
  const [adsLoadError, setAdsLoadError] = useState('');
  const [adsReloadKey, setAdsReloadKey] = useState(0);
  const [createAdOpen, setCreateAdOpen] = useState(false);
  const [editingAd, setEditingAd] = useState<PromotionalAd | null>(null);
  const [deletingAd, setDeletingAd] = useState<PromotionalAd | null>(null);
  const [isAdSaving, setIsAdSaving] = useState(false);
  const [isAdDeleting, setIsAdDeleting] = useState(false);
  const [adForm, setAdForm] = useState({
    title: '',
    subtitle: '',
    advertiserName: '',
    imageUrl: '',
    placement: 'hero-banner' as 'hero-banner' | 'sidebar' | 'feed-inline',
    targetUrl: '',
    isActive: true,
  });

  useEffect(() => {
    let active = true;
    setIsAdsLoading(true);
    setAdsLoadError('');
    apiClient.get<{ items: PromotionalAd[] }>('/admin/advertisements/placements')
      .then(({ data }) => {
        if (active) setAdvertisements(data.items);
      })
      .catch((error: unknown) => {
        console.error('Unable to load placement advertisements.', error);
        if (active) {
          setAdvertisements([]);
          setAdsLoadError('Unable to load placement advertisements. Check the connection and retry.');
        }
      })
      .finally(() => {
        if (active) setIsAdsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [adsReloadKey]);

  const placementAds = advertisements.filter((ad) =>
    placementFilter === 'all' || ad.placement === placementFilter
  );

  const resetAdForm = () => setAdForm({
    title: '',
    subtitle: '',
    advertiserName: '',
    imageUrl: '',
    placement: 'hero-banner',
    targetUrl: '',
    isActive: true,
  });

  const createAdvertisement = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!adForm.title.trim()) return;
    if (/^data:image\//i.test(adForm.imageUrl) && adForm.imageUrl.length > 900_000) {
      toast.error('Base64 images must be 900 KB or smaller. Use a hosted image URL for larger files.');
      return;
    }
    setIsAdSaving(true);
    try {
      const { data } = await apiClient.post<{ item: PromotionalAd }>('/admin/advertisements/placements', {
        ...adForm,
        title: adForm.title.trim(),
        subtitle: adForm.subtitle.trim(),
        advertiserName: adForm.advertiserName.trim() || 'Digital Ads',
        imageUrl: adForm.imageUrl.trim() || `https://placehold.co/800x240/4f46e5/ffffff?text=${encodeURIComponent(adForm.title.trim())}`,
        targetUrl: adForm.targetUrl.trim(),
      });
      setAdvertisements((current) => [data.item, ...current]);
      setAdsReloadKey((key) => key + 1);
      resetAdForm();
      setCreateAdOpen(false);
      toast.success('Advertisement created.');
    } catch (error: unknown) {
      console.error('Unable to create placement advertisement.', error);
      toast.error(getAdminSaveErrorMessage(
        error,
        'The advertisement could not be created. Check its fields and try again.',
      ));
    } finally {
      setIsAdSaving(false);
    }
  };

  const openEditAd = (ad: PromotionalAd) => {
    setEditingAd(ad);
    setAdForm({
      title: ad.title,
      subtitle: ad.subtitle,
      advertiserName: ad.advertiserName,
      imageUrl: ad.imageUrl,
      placement: ad.placement,
      targetUrl: ad.targetUrl,
      isActive: ad.isActive,
    });
  };

  const saveAd = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingAd || !adForm.title.trim()) return;
    if (/^data:image\//i.test(adForm.imageUrl) && adForm.imageUrl.length > 900_000) {
      toast.error('Base64 images must be 900 KB or smaller. Use a hosted image URL for larger files.');
      return;
    }
    setIsAdSaving(true);
    try {
      const { data } = await apiClient.patch<{ item: PromotionalAd }>(
        `/admin/advertisements/placements/${encodeURIComponent(editingAd.id)}`,
        {
          ...adForm,
          title: adForm.title.trim(),
          subtitle: adForm.subtitle.trim(),
          advertiserName: adForm.advertiserName.trim() || 'Digital Ads',
          imageUrl: adForm.imageUrl.trim() || `https://placehold.co/800x240/4f46e5/ffffff?text=${encodeURIComponent(adForm.title.trim())}`,
          targetUrl: adForm.targetUrl.trim(),
        },
      );
      setAdvertisements((current) => current.map((ad) => ad.id === editingAd.id ? data.item : ad));
      setAdsReloadKey((key) => key + 1);
      setEditingAd(null);
      toast.success('Advertisement updated.');
    } catch (error: unknown) {
      console.error('Unable to update placement advertisement.', error);
      toast.error(getAdminSaveErrorMessage(
        error,
        'The advertisement could not be updated. Check its fields and try again.',
      ));
    } finally {
      setIsAdSaving(false);
    }
  };

  const confirmDeleteAd = async () => {
    if (!deletingAd) return;
    setIsAdDeleting(true);
    try {
      await apiClient.delete(`/admin/advertisements/placements/${encodeURIComponent(deletingAd.id)}`);
      setAdvertisements((current) => current.filter((ad) => ad.id !== deletingAd.id));
      setAdsReloadKey((key) => key + 1);
      setDeletingAd(null);
      toast.success('Advertisement deleted.');
    } catch (error: unknown) {
      console.error('Unable to delete placement advertisement.', error);
      toast.error('The advertisement could not be deleted. Please try again.');
    } finally {
      setIsAdDeleting(false);
    }
  };
  return (
    <div className="space-y-6">
      <AdminContentList
        title="Manage Public Promotions"
        description="Manage job fairs, training programs, and career services"
        createLabel="Create Promotion"
        items={MOCK_ADVERTISEMENTS}
        publicRoute="/advertisements"
        apiEndpoint="/admin/advertisements/promotions"
        defaultStatus="published"
      />
      <AdminPageHeader
        title="Manage Promotional Advertisements"
        description={`${placementAds.length} placement advertisements`}
        action={<Button size="sm" onClick={() => setCreateAdOpen(true)}><Plus className="h-4 w-4" /> Create Advertisement</Button>}
      />
      <Card className="p-4">
        <select
          value={placementFilter}
          onChange={(event) => setPlacementFilter(event.target.value)}
          className="h-10 rounded-xl border border-slate-200 px-4 text-sm"
        >
          <option value="all">All Placements</option>
          <option value="hero-banner">Hero Banner</option>
          <option value="sidebar">Sidebar</option>
          <option value="feed-inline">Feed Inline</option>
        </select>
      </Card>
      {isAdsLoading && <p className="text-sm text-slate-500">Loading placement advertisements...</p>}
      {adsLoadError && (
        <div role="alert" className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <span>{adsLoadError}</span>
          <Button size="sm" variant="outline" onClick={() => setAdsReloadKey((key) => key + 1)}>Retry</Button>
        </div>
      )}
      <DataTable
        data={placementAds}
        keyExtractor={(ad) => ad.id}
        columns={[
          { key: 'title', header: 'Advertisement', render: (ad) => (
            <div><p className="font-medium text-slate-900">{ad.title}</p><p className="text-xs text-slate-500">{ad.advertiserName}</p></div>
          )},
          { key: 'placement', header: 'Placement', render: (ad) => <Badge variant="outline">{ad.placement}</Badge> },
          { key: 'clickCount', header: 'Clicks', render: (ad) => <span className="font-semibold text-indigo-700">{ad.clickCount}</span> },
          { key: 'status', header: 'Status', render: (ad) => <AdminStatusBadge status={ad.isActive ? 'published' : 'draft'} /> },
          { key: 'actions', header: 'Actions', className: 'text-right', render: (ad) => (
            <div className="flex items-center justify-end gap-3">
              <button type="button" onClick={() => openEditAd(ad)} className="text-sm font-medium text-indigo-600 hover:text-indigo-700">Edit</button>
              <button type="button" onClick={() => {
                apiClient.patch<{ item: PromotionalAd }>(
                  `/admin/advertisements/placements/${encodeURIComponent(ad.id)}`,
                  { isActive: !ad.isActive },
                ).then(({ data }) => {
                  setAdvertisements((current) => current.map((item) => item.id === ad.id ? data.item : item));
                  setAdsReloadKey((key) => key + 1);
                  toast.success(data.item.isActive ? 'Advertisement activated.' : 'Advertisement paused.');
                }).catch((error: unknown) => {
                  console.error('Unable to change placement advertisement status.', error);
                  toast.error('Advertisement status could not be updated. Please try again.');
                });
              }} className="text-sm font-medium text-slate-600 hover:text-slate-900">
                {ad.isActive ? 'Pause' : 'Activate'}
              </button>
              <button type="button" onClick={() => setDeletingAd(ad)} aria-label={`Delete ${ad.title}`} className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700"><Trash2 className="h-4 w-4" /></button>
            </div>
          )},
        ]}
      />
      <Modal
        isOpen={createAdOpen}
        onClose={() => setCreateAdOpen(false)}
        title="Create Advertisement"
        subtitle="Configure where this promotional advertisement appears."
        maxWidth="max-w-lg"
      >
        <form onSubmit={createAdvertisement} className="space-y-4">
          <label className="space-y-1.5 text-sm font-medium text-slate-700">
            Advertisement title
            <input required value={adForm.title} onChange={(event) => setAdForm((current) => ({ ...current, title: event.target.value }))} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5" />
          </label>
          <label className="space-y-1.5 text-sm font-medium text-slate-700">
            Subtitle
            <input value={adForm.subtitle} onChange={(event) => setAdForm((current) => ({ ...current, subtitle: event.target.value }))} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5" />
          </label>
          <label className="space-y-1.5 text-sm font-medium text-slate-700">
            Advertiser name
            <input value={adForm.advertiserName} onChange={(event) => setAdForm((current) => ({ ...current, advertiserName: event.target.value }))} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5" />
          </label>
          <label className="space-y-1.5 text-sm font-medium text-slate-700">
            Image URL or base64 image
            <input type="text" inputMode="url" value={adForm.imageUrl} onChange={(event) => setAdForm((current) => ({ ...current, imageUrl: event.target.value }))} placeholder="https://... or data:image/jpeg;base64,... (max 900 KB)" className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5" />
          </label>
          <label className="space-y-1.5 text-sm font-medium text-slate-700">
            Destination URL
            <input required type="url" value={adForm.targetUrl} onChange={(event) => setAdForm((current) => ({ ...current, targetUrl: event.target.value }))} placeholder="https://" className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5" />
          </label>
          <label className="space-y-1.5 text-sm font-medium text-slate-700">
            Placement
            <select value={adForm.placement} onChange={(event) => setAdForm((current) => ({ ...current, placement: event.target.value as typeof adForm.placement }))} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5">
              <option value="hero-banner">Hero Banner</option>
              <option value="sidebar">Sidebar</option>
              <option value="feed-inline">Feed Inline</option>
            </select>
          </label>
          <label className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-sm">
            <span><strong className="block text-slate-900">Advertisement active</strong><span className="text-slate-500">Display this placement on the public site</span></span>
            <input type="checkbox" checked={adForm.isActive} onChange={(event) => setAdForm((current) => ({ ...current, isActive: event.target.checked }))} />
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateAdOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={isAdSaving}>{isAdSaving ? 'Saving...' : 'Create Advertisement'}</Button>
          </div>
        </form>
      </Modal>
      <Modal isOpen={Boolean(editingAd)} onClose={() => setEditingAd(null)} title="Edit Advertisement" subtitle={editingAd?.title} maxWidth="max-w-lg">
        <form onSubmit={saveAd} className="space-y-4">
          <label className="space-y-1.5 text-sm font-medium text-slate-700">Advertisement title
            <input required value={adForm.title} onChange={(event) => setAdForm((current) => ({ ...current, title: event.target.value }))} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5" />
          </label>
          <label className="space-y-1.5 text-sm font-medium text-slate-700">Subtitle
            <input value={adForm.subtitle} onChange={(event) => setAdForm((current) => ({ ...current, subtitle: event.target.value }))} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5" />
          </label>
          <label className="space-y-1.5 text-sm font-medium text-slate-700">Advertiser name
            <input value={adForm.advertiserName} onChange={(event) => setAdForm((current) => ({ ...current, advertiserName: event.target.value }))} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5" />
          </label>
          <label className="space-y-1.5 text-sm font-medium text-slate-700">Image URL or base64 image
            <input type="text" inputMode="url" value={adForm.imageUrl} onChange={(event) => setAdForm((current) => ({ ...current, imageUrl: event.target.value }))} placeholder="HTTP(S) URL or base64 image (max 900 KB)" className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5" />
          </label>
          <label className="space-y-1.5 text-sm font-medium text-slate-700">Destination URL
            <input required type="url" value={adForm.targetUrl} onChange={(event) => setAdForm((current) => ({ ...current, targetUrl: event.target.value }))} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5" />
          </label>
          <label className="space-y-1.5 text-sm font-medium text-slate-700">Placement
            <select value={adForm.placement} onChange={(event) => setAdForm((current) => ({ ...current, placement: event.target.value as typeof adForm.placement }))} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5">
              <option value="hero-banner">Hero Banner</option><option value="sidebar">Sidebar</option><option value="feed-inline">Feed Inline</option>
            </select>
          </label>
          <label className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-sm">
            <span><strong className="block text-slate-900">Advertisement active</strong><span className="text-slate-500">Display this placement on the public site</span></span>
            <input type="checkbox" checked={adForm.isActive} onChange={(event) => setAdForm((current) => ({ ...current, isActive: event.target.checked }))} />
          </label>
          <div className="flex justify-end gap-3"><Button type="button" variant="outline" onClick={() => setEditingAd(null)}>Cancel</Button><Button type="submit" disabled={isAdSaving}>{isAdSaving ? 'Saving...' : 'Save changes'}</Button></div>
        </form>
      </Modal>
      <Modal isOpen={Boolean(deletingAd)} onClose={() => setDeletingAd(null)} title="Delete advertisement?" subtitle={deletingAd?.title} maxWidth="max-w-md">
        <p className="text-sm text-slate-600">This advertisement will be removed from admin management.</p>
        <div className="mt-6 flex justify-end gap-3"><Button type="button" variant="outline" onClick={() => setDeletingAd(null)}>Cancel</Button><Button type="button" variant="danger" disabled={isAdDeleting} onClick={confirmDeleteAd}>{isAdDeleting ? 'Deleting...' : 'Delete advertisement'}</Button></div>
      </Modal>
    </div>
  );
}

export function AdminManageDrivesPage() {
  return <AdminContentList
    title="Manage Recruitment Drives"
    description="Coordinate campus and lateral hiring campaigns"
    createLabel="Create Drive"
    items={MOCK_RECRUITMENT_DRIVES.map((drive) => ({
      ...drive,
      bannerImage: drive.bannerImage ?? '',
    }))}
    publicRoute="/recruitment-drives"
    apiEndpoint="/admin/recruitment-drives"
  />;
}

export function AdminCategoriesPage() {
  const { refreshCategories } = useJobCategories();
  const [categories, setCategories] = useState<JobCategoryRecord[]>([]);
  const [newCategory, setNewCategory] = useState('');
  const [editingCategory, setEditingCategory] = useState<JobCategoryRecord | null>(null);
  const [editCategoryName, setEditCategoryName] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError('');
    categoryService.listAdmin()
      .then((items) => {
        if (active) setCategories(items);
      })
      .catch((error: unknown) => {
        console.error('Unable to load job categories.', error);
        if (active) {
          setCategories([]);
          setLoadError('Categories could not be loaded. Check the backend connection and try again.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const addCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = newCategory.trim();
    if (!value) return;
    setIsSaving(true);
    setSaveError('');
    try {
      const created = await categoryService.create(value);
      const updated = [...categories, created].sort((a, b) => a.name.localeCompare(b.name));
      setCategories(updated);
      setNewCategory('');
      toast.success('Category added.');
      refreshCategories().catch((error: unknown) => {
        console.error('Unable to refresh public job categories.', error);
      });
    } catch (error: unknown) {
      console.error('Unable to add job category.', error);
      setSaveError(getAdminSaveErrorMessage(error, 'Category could not be added.'));
    } finally {
      setIsSaving(false);
    }
  };

  const saveCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const updated = editCategoryName.trim();
    if (!editingCategory || !updated) return;
    setIsSaving(true);
    setSaveError('');
    try {
      const result = await categoryService.update(editingCategory.id, updated);
      const updatedCategories = categories
        .map((category) => category.id === result.id ? result : category)
        .sort((a, b) => a.name.localeCompare(b.name));
      setCategories(updatedCategories);
      setEditingCategory(null);
      toast.success('Category updated.');
      refreshCategories().catch((error: unknown) => {
        console.error('Unable to refresh public job categories.', error);
      });
    } catch (error: unknown) {
      console.error('Unable to update job category.', error);
      setSaveError(getAdminSaveErrorMessage(error, 'Category could not be updated.'));
    } finally {
      setIsSaving(false);
    }
  };

  const removeCategory = async (category: JobCategoryRecord) => {
    if (categories.length === 1) {
      toast.error('Keep at least one job category.');
      return;
    }

    setDeletingId(category.id);
    try {
      await categoryService.delete(category.id);
      const updatedCategories = categories.filter((value) => value.id !== category.id);
      setCategories(updatedCategories);
      toast.success('Category removed.');
      refreshCategories().catch((error: unknown) => {
        console.error('Unable to refresh public job categories.', error);
      });
    } catch (error: unknown) {
      console.error('Unable to remove job category.', error);
      toast.error(getAdminSaveErrorMessage(error, 'Category could not be removed.'));
    } finally {
      setDeletingId('');
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Manage Categories"
        description="Job categories and taxonomy management"
      />
      <Card className="p-6">
        <div className="space-y-5">
          {loadError ? (
            <div className="flex items-center justify-between gap-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
              <span>{loadError}</span>
              <Button size="sm" onClick={() => setReloadKey((key) => key + 1)}>Retry</Button>
            </div>
          ) : (
          <>
          {saveError && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">{saveError}</p>}
          <form className="flex gap-3" onSubmit={addCategory}>
            <input
              required
              maxLength={100}
              value={newCategory}
              onChange={(event) => setNewCategory(event.target.value)}
              placeholder="New category name"
              className="h-10 flex-1 rounded-xl border border-slate-200 px-4 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
            <Button type="submit" size="sm" disabled={isSaving}>{isSaving ? 'Adding...' : <><Plus className="h-4 w-4" /> Add Category</>}</Button>
          </form>
          {isLoading ? (
            <p className="py-4 text-sm text-slate-500">Loading categories...</p>
          ) : categories.length === 0 ? (
            <p className="py-4 text-sm text-slate-500">No job categories are available.</p>
          ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <div key={category.id} className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
                <Badge variant="outline">{category.name}</Badge>
                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => { setEditingCategory(category); setEditCategoryName(category.name); setSaveError(''); }} className="text-xs font-medium text-indigo-600 hover:text-indigo-700">Edit</button>
                  <button
                    type="button"
                    disabled={Boolean(deletingId)}
                    onClick={() => removeCategory(category)}
                    className="text-xs font-medium text-rose-600 hover:text-rose-700"
                  >
                    {deletingId === category.id ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </div>
            ))}
          </div>
          )}
          </>
          )}
        </div>
      </Card>
      <Modal isOpen={Boolean(editingCategory)} onClose={() => { setEditingCategory(null); setSaveError(''); }} title="Edit job category" maxWidth="max-w-md">
        <form onSubmit={saveCategory} className="space-y-4">
          <label className="block space-y-1.5 text-sm font-medium text-slate-700">Category name
            <input required maxLength={100} value={editCategoryName} onChange={(event) => setEditCategoryName(event.target.value)} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5" />
          </label>
          {saveError && <p className="text-sm text-rose-700" role="alert">{saveError}</p>}
          <div className="flex justify-end gap-3"><Button type="button" variant="outline" disabled={isSaving} onClick={() => setEditingCategory(null)}>Cancel</Button><Button type="submit" disabled={isSaving}>{isSaving ? 'Saving...' : 'Save changes'}</Button></div>
        </form>
      </Modal>
    </div>
  );
}

export function AdminAnalyticsPage() {
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(false);

    fetchAdminDashboard()
      .then((data) => {
        if (active) setDashboard(data);
      })
      .catch((error: unknown) => {
        console.error('Unable to load analytics data.', error);
        if (active) {
          setDashboard(null);
          setLoadError(true);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);
  
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Analytics & Reports"
        description="Detailed performance metrics and insights"
      />
      {isLoading ? (
        <Card className="p-6 text-sm text-slate-500">Loading analytics...</Card>
      ) : loadError || !dashboard ? (
        <Card className="flex flex-col items-start gap-4 p-6">
          <p className="text-sm text-rose-700">Analytics could not be loaded. Check the backend connection and try again.</p>
          <Button size="sm" onClick={() => setReloadKey((key) => key + 1)}>Retry</Button>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Total Job Views" value={dashboard.stats.jobs.totalViews.toLocaleString()} icon={Eye} color="indigo" />
            <StatCard title="Total Apply Clicks" value={dashboard.stats.jobs.totalClicks.toLocaleString()} icon={MousePointerClick} color="violet" />
            <StatCard title="Campaign Clicks" value={dashboard.stats.campaigns.totalClicks.toLocaleString()} icon={Megaphone} color="orange" />
            <StatCard title="Ad Views" value={dashboard.stats.advertisements.totalViews.toLocaleString()} icon={Tag} color="amber" />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-6">
              <h2 className="mb-4 font-display text-lg font-semibold text-slate-900">Weekly Job Views</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dashboard.weeklyAnalytics}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
                    <YAxis stroke="#64748b" fontSize={12} />
                    <Tooltip />
                    <Line type="monotone" dataKey="jobViews" stroke="#4f46e5" strokeWidth={2} name="Job Views" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card className="p-6">
              <h2 className="mb-4 font-display text-lg font-semibold text-slate-900">Weekly Apply Clicks</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dashboard.weeklyAnalytics}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
                    <YAxis stroke="#64748b" fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="applyClicks" fill="#7c3aed" radius={[6, 6, 0, 0]} name="Apply Clicks" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

interface AdminPortalSettings {
  siteName: string;
  contactEmail: string;
  phoneNumber: string;
  enableExternalRedirects: boolean;
}

interface AdminProfile {
  name: string;
  email: string;
}

export function AdminSettingsPage() {
  const [settings, setSettings] = useState<AdminPortalSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(false);
    apiClient.get<{ settings: AdminPortalSettings }>('/admin/settings')
      .then(({ data }) => {
        if (active) setSettings(data.settings);
      })
      .catch((error: unknown) => {
        console.error('Unable to load site settings.', error);
        if (active) {
          setSettings(null);
          setLoadError(true);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const saveSettings = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!settings) return;

    setIsSaving(true);
    setSaveError('');
    try {
      const { data } = await apiClient.put<{ settings: AdminPortalSettings }>('/admin/settings', settings);
      setSettings(data.settings);
      setExternalRedirectsEnabled(data.settings.enableExternalRedirects);
      toast.success('Website settings saved.');
    } catch (error: unknown) {
      console.error('Unable to save site settings.', error);
      setSaveError(getAdminSaveErrorMessage(error, 'Settings could not be saved. Check the fields and try again.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Settings"
        description="Configure platform settings and preferences"
      />
      {isLoading ? (
        <Card className="p-6 text-sm text-slate-500">Loading settings...</Card>
      ) : loadError || !settings ? (
        <Card className="flex flex-col items-start gap-4 p-6">
          <p className="text-sm text-rose-700">Settings could not be loaded. Check the backend connection and try again.</p>
          <Button size="sm" onClick={() => setReloadKey((key) => key + 1)}>Retry</Button>
        </Card>
      ) : (
        <Card className="p-6">
          <form className="space-y-5" onSubmit={saveSettings}>
            {saveError && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">{saveError}</p>}
            <div className="grid gap-5 md:grid-cols-2">
              <label className="space-y-1.5 text-sm font-medium text-slate-700">
                Website name
                <input
                  required
                  maxLength={120}
                  value={settings.siteName}
                  onChange={(event) => setSettings((current) => current && ({ ...current, siteName: event.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2"
                />
              </label>
              <label className="space-y-1.5 text-sm font-medium text-slate-700">
                Contact email
                <input
                  required
                  type="email"
                  maxLength={254}
                  value={settings.contactEmail}
                  onChange={(event) => setSettings((current) => current && ({ ...current, contactEmail: event.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2"
                />
              </label>
              <label className="space-y-1.5 text-sm font-medium text-slate-700">
                Contact phone
                <input
                  required
                  minLength={3}
                  maxLength={32}
                  value={settings.phoneNumber}
                  onChange={(event) => setSettings((current) => current && ({ ...current, phoneNumber: event.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2"
                />
              </label>
            </div>
            <div className="space-y-3 border-t border-slate-100 pt-5">
              <label className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-sm">
                <span><strong className="block text-slate-900">External application redirects</strong><span className="text-slate-500">Allow external redirects; job destinations remain locked until payment is verified</span></span>
                <input type="checkbox" checked={settings.enableExternalRedirects} onChange={(event) => setSettings((current) => current && ({ ...current, enableExternalRedirects: event.target.checked }))} />
              </label>
            </div>
            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={isSaving}>{isSaving ? 'Saving...' : 'Save Settings'}</Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}

export function AdminProfilePage() {
  const { user, updateUser } = useAuth();
  const [profile, setProfile] = useState<AdminProfile>({
    name: user?.name ?? '',
    email: user?.email ?? '',
  });
  const [hasEditedProfile, setHasEditedProfile] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (user && !hasEditedProfile) setProfile({ name: user.name, email: user.email });
  }, [user?.id, user?.name, user?.email, hasEditedProfile]);

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setSaveError('');
    try {
      const { data } = await apiClient.patch<{ user: NonNullable<typeof user> }>('/auth/me', profile);
      updateUser(data.user);
      setProfile({ name: data.user.name, email: data.user.email });
      setHasEditedProfile(false);
      toast.success('Admin profile updated.');
    } catch (error: unknown) {
      console.error('Unable to update admin profile.', error);
      setSaveError(getAdminSaveErrorMessage(error, 'Profile could not be updated. Check the fields and try again.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Admin Profile"
        description="Manage your account details and preferences"
      />
      <Card className="p-6">
        <div className="grid gap-6 md:grid-cols-[auto_1fr]">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-indigo-100 text-2xl font-bold text-indigo-700">
            {profile.name.trim().charAt(0) || 'A'}
          </div>
          <form className="space-y-5" onSubmit={saveProfile}>
            {saveError && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">{saveError}</p>}
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="space-y-1.5 text-sm font-medium text-slate-700">
                Full name
                <input required maxLength={120} value={profile.name} onChange={(event) => {
                  setHasEditedProfile(true);
                  setProfile((current) => ({ ...current, name: event.target.value }));
                }} className="w-full rounded-xl border border-slate-200 px-3.5 py-2" />
              </label>
              <label className="space-y-1.5 text-sm font-medium text-slate-700">
                Email address
                <input required type="email" maxLength={254} value={profile.email} onChange={(event) => {
                  setHasEditedProfile(true);
                  setProfile((current) => ({ ...current, email: event.target.value }));
                }} className="w-full rounded-xl border border-slate-200 px-3.5 py-2" />
              </label>
            </div>
            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={isSaving}>{isSaving ? 'Saving...' : 'Update Profile'}</Button>
            </div>
          </form>
        </div>
      </Card>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   PLACEHOLDER FOR EDIT/CREATE FORMS
══════════════════════════════════════════════════════════════════════════ */

export function AdminSectionPlaceholder({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Card className="space-y-2">
      <h1 className="font-display text-2xl font-bold text-slate-900">{title}</h1>
      <p className="text-sm text-slate-600">{description}</p>
    </Card>
  );
}

