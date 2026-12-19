import { useState, useRef, useEffect, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Search,
  MapPin,
  Briefcase,
  ArrowRight,
  ShieldCheck,
  ExternalLink,
  Sparkles,
  TrendingUp,
  GraduationCap,
  Zap,
  Star,
  Clock,
  Calendar,
  Building2,
  CheckCircle2,
  Layers,
  RefreshCw,
  MousePointerClick,
  Bell,
  Code2,
  BarChart3,
  Brain,
  Megaphone,
  HeartHandshake,
  Landmark,
  Headphones,
  Cog,
  Network,
  ChevronRight,
  IndianRupee,
  Info,
  Rocket,
} from 'lucide-react';
import { MOCK_JOBS } from '@/data/jobs';
import { MOCK_COMPANIES } from '@/data/companies';
import { MOCK_INTERNSHIPS } from '@/data/internships';
import { MOCK_RECRUITMENT_DRIVES } from '@/data/promotionalAds';
import { ROUTES } from '@/constants';
import { useJobCategories } from '@/context/JobCategoriesContext';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Container } from '@/components/ui/Container';
import { CompanyLogo } from '@/components/ui/CompanyLogo';
import { JobTypeBadge } from '@/components/ui/JobTypeBadge';
import { GoogleFormApplyLink } from '@/components/public/GoogleFormApplyLink';
import { handleExternalApplicationRedirect } from '@/services/clickTrackingService';
import { apiClient } from '@/api/client';
import { toast } from 'sonner';
import { cn } from '@/utils/cn';
import type { Internship, PromotionalAd, RecruitmentDrive, WalkInInterview } from '@/types';

/* ══════════════════════════════════════════════════════════════════════════
   HELPER DATA
══════════════════════════════════════════════════════════════════════════ */

const QUICK_SEARCHES = [
  'Software Developer',
  'Python Developer',
  'Data Analyst',
  'Frontend Developer',
  'Digital Marketing',
  'Freshers Jobs',
];

const CATEGORY_META: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  'Software Development':    { icon: Code2,          color: 'text-indigo-600',  bg: 'bg-indigo-50' },
  'Data Analytics':          { icon: BarChart3,       color: 'text-sky-600',     bg: 'bg-sky-50' },
  'Artificial Intelligence': { icon: Brain,           color: 'text-violet-600',  bg: 'bg-violet-50' },
  'Digital Marketing':       { icon: Megaphone,       color: 'text-orange-600',  bg: 'bg-orange-50' },
  'Human Resources':         { icon: HeartHandshake,  color: 'text-pink-600',    bg: 'bg-pink-50' },
  Finance:                   { icon: Landmark,        color: 'text-emerald-600', bg: 'bg-emerald-50' },
  'Customer Support':        { icon: Headphones,      color: 'text-teal-600',    bg: 'bg-teal-50' },
  Engineering:               { icon: Cog,             color: 'text-blue-600',    bg: 'bg-blue-50' },
  'Business Development':    { icon: TrendingUp,      color: 'text-amber-600',   bg: 'bg-amber-50' },
  'IT Support':              { icon: Network,         color: 'text-slate-600',   bg: 'bg-slate-100' },
};

const PLATFORM_BENEFITS = [
  { icon: Zap,              title: 'Free Job Discovery',    desc: 'Browse jobs and opportunities at zero cost; the application fee excludes internships and other programs.', color: 'text-amber-600',  bg: 'bg-amber-50' },
  { icon: MousePointerClick,title: 'Simple Job Applications', desc: 'Apply through Google Forms and see Applied after submission is confirmed.',                         color: 'text-indigo-600', bg: 'bg-indigo-50' },
  { icon: Search,           title: 'Smart Job Search',      desc: 'Filter by title, location, and category to find the most relevant roles fast.',               color: 'text-sky-600',    bg: 'bg-sky-50' },
  { icon: Layers,           title: 'Multiple Career Paths', desc: 'Full-time roles, internships, walk-ins, and campus drives — all in one place.',               color: 'text-violet-600', bg: 'bg-violet-50' },
  { icon: RefreshCw,        title: 'Regularly Updated',     desc: 'Fresh job advertisements are published and updated continuously.',                             color: 'text-emerald-600',bg: 'bg-emerald-50' },
  { icon: ShieldCheck,      title: 'Verified Listings',     desc: 'Every advertisement is vetted and linked to an official employer career portal.',              color: 'text-rose-600',   bg: 'bg-rose-50' },
];

function getSortedJobs() {
  return [...MOCK_JOBS].sort(
    (a, b) => new Date(b.postedDate).getTime() - new Date(a.postedDate).getTime()
  );
}

function relativeDate(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff < 7)  return `${diff} days ago`;
  if (diff < 30) return `${Math.floor(diff / 7)}w ago`;
  return `${Math.floor(diff / 30)}mo ago`;
}

/* ══════════════════════════════════════════════════════════════════════════
   SECTION COMPONENTS
══════════════════════════════════════════════════════════════════════════ */

/* ── Hero search bar ──────────────────────────────────────────────────── */
function HeroSearchBar() {
  const navigate = useNavigate();
  const { categories } = useJobCategories();
  const [query,    setQuery]    = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState('');

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query)    params.set('q',        query);
    if (location) params.set('location', location);
    if (category) params.set('category', category);
    navigate(`${ROUTES.JOBS}?${params.toString()}`);
  };

  const handleQuickSearch = (term: string) =>
    navigate(`${ROUTES.JOBS}?q=${encodeURIComponent(term)}`);

  return (
    <div className="w-full">
      <form
        onSubmit={handleSearch}
        className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-indigo-100/30 sm:flex-row"
        role="search"
        aria-label="Job search"
      >
        {/* Title / skills */}
        <div className="flex flex-1 items-center gap-3 border-b border-slate-100 px-4 py-3 sm:border-b-0 sm:border-r">
          <Search className="h-5 w-5 shrink-0 text-indigo-500" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Job title, skills or company…"
            aria-label="Job title or skills"
            className="w-full bg-transparent text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
        </div>
        {/* Location */}
        <div className="flex flex-1 items-center gap-3 border-b border-slate-100 px-4 py-3 sm:border-b-0 sm:border-r">
          <MapPin className="h-5 w-5 shrink-0 text-indigo-400" aria-hidden="true" />
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="City or Remote…"
            aria-label="Location"
            className="w-full bg-transparent text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
        </div>
        {/* Category */}
        <div className="flex flex-1 items-center gap-3 border-b border-slate-100 px-4 py-3 sm:border-b-0 sm:border-r">
          <Briefcase className="h-5 w-5 shrink-0 text-indigo-400" aria-hidden="true" />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Job category"
            className="w-full appearance-none bg-transparent text-sm font-medium text-slate-700 focus:outline-none cursor-pointer"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        {/* Submit */}
        <div className="p-2.5">
          <button
            type="submit"
            className="flex h-full w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#3730A3] to-[#2563EB] px-6 py-3 text-sm font-bold text-white shadow-sm transition-all hover:brightness-110 hover:shadow-md sm:w-auto"
          >
            <Search className="h-4 w-4" />
            Search Jobs
          </button>
        </div>
      </form>

      {/* Quick search pills */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-500">Popular:</span>
        {QUICK_SEARCHES.map((term) => (
          <button
            key={term}
            type="button"
            onClick={() => handleQuickSearch(term)}
            className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 transition-all hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
          >
            {term}
          </button>
        ))}
      </div>
    </div>
  );
}


/* ── Stats strip ──────────────────────────────────────────────────────── */
function StatsStrip() {
  const stats = [
    { value: `${MOCK_JOBS.length}+`,                 label: 'Available Jobs',           icon: Briefcase,     color: 'text-indigo-600',  bg: 'bg-indigo-50' },
    { value: `${MOCK_COMPANIES.length}+`,            label: 'Hiring Companies',         icon: Building2,     color: 'text-sky-600',     bg: 'bg-sky-50' },
    { value: `${MOCK_INTERNSHIPS.length}+`,          label: 'Internship Opportunities', icon: GraduationCap, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { value: `${MOCK_RECRUITMENT_DRIVES.length}+`,   label: 'Recruitment Campaigns',    icon: Rocket,        color: 'text-orange-600',  bg: 'bg-orange-50' },
  ];

  return (
    <section className="border-b border-slate-100 bg-white py-10" aria-label="Platform statistics">
      <Container>
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
          {stats.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.label}
                className="flex flex-col items-center gap-3 rounded-2xl border border-slate-100 bg-white p-5 text-center shadow-sm transition-all hover:border-indigo-100 hover:shadow-md"
              >
                <span className={cn('flex h-11 w-11 items-center justify-center rounded-xl', s.bg)}>
                  <Icon className={cn('h-5 w-5', s.color)} />
                </span>
                <div>
                  <p className={cn('font-display text-3xl font-extrabold', s.color)}>{s.value}</p>
                  <p className="mt-0.5 text-xs font-medium text-slate-500">{s.label}</p>
                </div>
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}

/* ── Category card ────────────────────────────────────────────────────── */
function CategoryCard({ category }: { category: string }) {
  const meta     = CATEGORY_META[category] ?? { icon: Briefcase, color: 'text-indigo-600', bg: 'bg-indigo-50' };
  const Icon     = meta.icon;
  const jobCount = MOCK_JOBS.filter((j) => j.category === category).length;

  return (
    <Link
      to={`${ROUTES.JOBS}?category=${encodeURIComponent(category)}`}
      className="group flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3730A3]"
    >
      <span className={cn('flex h-12 w-12 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110', meta.bg)}>
        <Icon className={cn('h-6 w-6', meta.color)} />
      </span>
      <div>
        <p className="text-sm font-semibold leading-tight text-slate-900">{category}</p>
        <p className="mt-1 text-xs text-slate-400">{jobCount} {jobCount === 1 ? 'opening' : 'openings'}</p>
      </div>
      <span className="text-[0.65rem] font-semibold text-indigo-600 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
        Explore →
      </span>
    </Link>
  );
}

/* ── Featured job card ────────────────────────────────────────────────── */
function FeaturedJobCard({ job }: { job: (typeof MOCK_JOBS)[0] }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg">
      {job.isFeatured && <div className="h-1 w-full bg-gradient-to-r from-[#3730A3] to-[#2563EB]" />}

      <div className="flex flex-1 flex-col gap-4 p-5">
        {/* Top row */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <CompanyLogo src={job.companyLogo} name={job.companyName} size="md" />
            <div className="min-w-0">
              <Link
                to={`/jobs/${job.slug}`}
                className="line-clamp-1 font-display text-sm font-bold text-slate-900 transition-colors hover:text-[#3730A3]"
              >
                {job.title}
              </Link>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                <Building2 className="h-3 w-3" />{job.companyName}
              </p>
            </div>
          </div>
          {job.isFeatured && (
            <Badge variant="brand" className="shrink-0 gap-1">
              <Star className="h-2.5 w-2.5" />
              Featured
            </Badge>
          )}
        </div>

        {/* Meta chips */}
        <div className="flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-50 px-2 py-1 text-xs text-slate-600">
            <MapPin className="h-3 w-3 text-slate-400" />{job.location}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-50 px-2 py-1 text-xs text-slate-600">
            <Briefcase className="h-3 w-3 text-slate-400" />{job.experienceRange}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-50 px-2 py-1 text-xs text-slate-600">
            <Clock className="h-3 w-3 text-slate-400" />{job.workMode}
          </span>
        </div>

        {/* Type + skills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <JobTypeBadge type={job.employmentType} />
          {job.requiredSkills.slice(0, 3).map((skill) => (
            <Badge key={skill} variant="default">{skill}</Badge>
          ))}
        </div>

        {/* Footer */}
        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4">
          <div>
            <p className="text-[0.6rem] uppercase tracking-wider text-slate-400">Salary</p>
            <p className="mt-0.5 inline-flex items-center gap-0.5 text-sm font-bold text-slate-900">
              <IndianRupee className="h-3.5 w-3.5" />
              {job.salaryRange.replace('₹', '')}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link to={`/jobs/${job.slug}`}>
              <Button variant="outline" size="sm">Details</Button>
            </Link>
            <GoogleFormApplyLink
              jobSlug={job.slug}
              appliedContent={(
                <Button variant="secondary" size="sm" disabled>
                  Applied <CheckCircle2 className="h-3.5 w-3.5" />
                </Button>
              )}
            >
              {(status) => (
                <Button variant="primary" size="sm">
                  {status === 'Pending' ? 'Continue' : 'Apply'}
                  <ExternalLink className="h-3.5 w-3.5" />
                </Button>
              )}
            </GoogleFormApplyLink>
          </div>
        </div>
      </div>
    </article>
  );
}

/* ── Latest job row ───────────────────────────────────────────────────── */
function LatestJobRow({ job }: { job: (typeof MOCK_JOBS)[0] }) {
  return (
    <article className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 transition-all hover:border-indigo-200 hover:shadow-md">
      <div className="flex items-center gap-3 min-w-0">
        <CompanyLogo src={job.companyLogo} name={job.companyName} size="sm" />
        <div className="min-w-0">
          <Link
            to={`/jobs/${job.slug}`}
            className="line-clamp-1 text-sm font-semibold text-slate-900 transition-colors hover:text-[#3730A3]"
          >
            {job.title}
          </Link>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1"><Building2 className="h-3 w-3" />{job.companyName}</span>
            <span className="hidden sm:inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{job.location}</span>
            <span className="inline-flex items-center gap-1"><Briefcase className="h-3 w-3" />{job.experienceRange}</span>
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <div className="hidden flex-col items-end gap-0.5 sm:flex">
          <JobTypeBadge type={job.employmentType} />
          <span className="text-[0.65rem] text-slate-400">{relativeDate(job.postedDate)}</span>
        </div>
        <Link to={`/jobs/${job.slug}`}>
          <Button variant="outline" size="sm">View <ChevronRight className="h-3.5 w-3.5" /></Button>
        </Link>
      </div>
    </article>
  );
}

/* ── Company showcase card ────────────────────────────────────────────── */
function CompanyCard({ company }: { company: (typeof MOCK_COMPANIES)[0] }) {
  return (
    <article className="group flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <CompanyLogo src={company.logo} name={company.name} size="md" />
        {company.isVerified && <Badge variant="success" dot className="shrink-0">Verified</Badge>}
      </div>

      <div>
        <Link
          to={`/companies/${company.slug}`}
          className="line-clamp-1 font-display text-base font-bold text-slate-900 transition-colors hover:text-[#3730A3]"
        >
          {company.name}
        </Link>
        <p className="mt-0.5 text-xs font-medium text-slate-500">{company.industry}</p>
        <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
          <MapPin className="h-3 w-3" />{company.headquarters}
        </p>
      </div>

      <p className="line-clamp-2 text-xs leading-relaxed text-slate-500">{company.description}</p>

      <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3">
        <Badge variant="brand">
          {company.activeJobsCount} open {company.activeJobsCount === 1 ? 'role' : 'roles'}
        </Badge>
        <Link to={`/companies/${company.slug}`}>
          <Button variant="outline" size="sm">View <ChevronRight className="h-3.5 w-3.5" /></Button>
        </Link>
      </div>
    </article>
  );
}

/* ── Internship card ──────────────────────────────────────────────────── */
function InternshipCard({ intern }: { intern: Internship }) {
  const onApply = () =>
    handleExternalApplicationRedirect({
      entityType: 'internship',
      entityId: intern.id,
      targetUrl: intern.officialApplicationUrl,
      employerName: intern.companyName,
      persistClickEvent: true,
    });

  return (
    <article className="group flex flex-col gap-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-lg">
      <div className="h-1 w-full bg-gradient-to-r from-emerald-400 to-teal-500" />
      <div className="flex flex-1 flex-col gap-4 px-5 pb-5">
        <div className="flex items-center gap-3">
          <CompanyLogo src={intern.companyLogo} name={intern.companyName} size="sm" />
          <div>
            <p className="font-display text-sm font-bold leading-tight text-slate-900">{intern.title}</p>
            <p className="text-xs text-slate-500">{intern.companyName}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge variant="success" size="md" className="gap-1.5">
            <IndianRupee className="h-3 w-3" />{intern.stipend}
          </Badge>
          <Badge size="md" className="gap-1.5">
            <Clock className="h-3 w-3" />{intern.duration}
          </Badge>
          <Badge size="md" className="gap-1.5">
            <MapPin className="h-3 w-3" />{intern.location} · {intern.workMode}
          </Badge>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {intern.requiredSkills.slice(0, 4).map((s) => (
            <span key={s} className="rounded-md border border-slate-100 bg-slate-50 px-2 py-0.5 text-[0.65rem] font-medium text-slate-600">{s}</span>
          ))}
        </div>

        <div className="mt-auto flex items-center gap-2 border-t border-slate-100 pt-4">
          <Link to={`/internships/${intern.slug}`} className="flex-1">
            <Button variant="outline" size="sm" className="w-full">View Details</Button>
          </Link>
          <Button variant="primary" size="sm" onClick={onApply} className="flex-1">
            Apply <ExternalLink className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </article>
  );
}

/* ── Walk-in card ─────────────────────────────────────────────────────── */
function WalkInCard({ walkIn }: { walkIn: WalkInInterview }) {
  const onView = () =>
    handleExternalApplicationRedirect({
      entityType: 'walk-in',
      entityId: walkIn.id,
      targetUrl: walkIn.officialNotificationUrl,
      employerName: walkIn.companyName,
      persistClickEvent: true,
    });

  const d = new Date(walkIn.interviewDate);

  return (
    <article className="group flex gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg">
      {/* Date badge */}
      <div className="flex shrink-0 flex-col items-center justify-center rounded-xl bg-indigo-50 px-3 py-3 text-center min-w-[56px]">
        <span className="font-display text-lg font-extrabold leading-none text-[#3730A3]">{d.getDate()}</span>
        <span className="mt-0.5 text-[0.6rem] font-semibold uppercase tracking-widest text-indigo-500">
          {d.toLocaleString('en-IN', { month: 'short' })}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="line-clamp-1 font-display text-sm font-bold text-slate-900">{walkIn.title}</p>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
              <Building2 className="h-3 w-3" />{walkIn.companyName}
            </p>
          </div>
          <Badge variant="accent" className="shrink-0">Upcoming</Badge>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3 text-indigo-500" />{walkIn.interviewTime}</span>
          <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3 text-indigo-500" />{walkIn.city}</span>
          <span className="inline-flex items-center gap-1"><Briefcase className="h-3 w-3 text-indigo-500" />{walkIn.experienceRange} exp.</span>
        </div>

        <p className="mt-1.5 line-clamp-1 text-xs text-slate-400">📍 {walkIn.venue}</p>

        <button
          onClick={onView}
          className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#3730A3] transition-colors hover:text-[#312E81]"
        >
          View Official Notice <ExternalLink className="h-3 w-3" />
        </button>
      </div>
    </article>
  );
}

/* ── Promo ad card ────────────────────────────────────────────────────── */
function PromoAdCard({ ad }: { ad: PromotionalAd }) {
  const onView = () =>
    handleExternalApplicationRedirect({
      entityType: 'promo-ad',
      entityId: ad.id,
      targetUrl: ad.targetUrl,
      employerName: ad.advertiserName,
      persistClickEvent: true,
    });

  return (
    <article
      className="group relative flex cursor-pointer flex-col justify-between gap-4 overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-600 to-[#2563EB] p-6 text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl"
      onClick={onView}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onView()}
      aria-label={`View campaign: ${ad.title}`}
    >
      <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-orange-500/20 blur-2xl" aria-hidden="true" />

      <div className="relative">
        <Badge className="mb-3 border-white/20 bg-white/15 text-[0.65rem] text-white">
          <Megaphone className="h-3 w-3" /> Hiring Campaign
        </Badge>
        <h3 className="font-display text-base font-bold leading-snug">{ad.title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-indigo-200">{ad.subtitle}</p>
        <p className="mt-2 text-xs text-indigo-300">By {ad.advertiserName}</p>
      </div>

      <button
        onClick={(e) => { e.stopPropagation(); onView(); }}
        className="relative mt-2 inline-flex w-fit items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#3730A3] transition-all hover:bg-indigo-50"
      >
        View Campaign <ExternalLink className="h-3.5 w-3.5" />
      </button>
    </article>
  );
}

function HeroPlacementAd({ ad }: { ad: PromotionalAd }) {
  const [imageUnavailable, setImageUnavailable] = useState(false);
  const onView = () =>
    handleExternalApplicationRedirect({
      entityType: 'promo-ad',
      entityId: ad.id,
      targetUrl: ad.targetUrl,
      employerName: ad.advertiserName,
      persistClickEvent: true,
    });

  return (
    <article className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-950 via-indigo-800 to-violet-700 shadow-lg">
      {!imageUnavailable && (
        <img
          src={ad.imageUrl}
          alt=""
          className="absolute inset-0 -z-10 h-full w-full object-cover"
          onError={() => setImageUnavailable(true)}
        />
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-slate-950/90 via-indigo-950/75 to-indigo-900/35" />
      <div className="flex min-h-52 flex-col items-start justify-center gap-5 p-7 sm:flex-row sm:items-center sm:justify-between sm:p-10">
        <div className="max-w-2xl">
          <span className="inline-flex rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold text-white/90">
            Sponsored
          </span>
          <h2 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">{ad.title}</h2>
          {ad.subtitle && <p className="mt-2 text-sm text-indigo-100 sm:text-base">{ad.subtitle}</p>}
          <p className="mt-2 text-xs text-indigo-200">By {ad.advertiserName}</p>
        </div>
        <Button type="button" onClick={onView} className="shrink-0 bg-white text-indigo-800 hover:bg-indigo-50">
          Learn More <ExternalLink className="h-4 w-4" />
        </Button>
      </div>
    </article>
  );
}

/* ── Recruitment drive card ───────────────────────────────────────────── */
function DriveCard({ drive }: { drive: RecruitmentDrive }) {
  const onView = () =>
    handleExternalApplicationRedirect({
      entityType: 'drive',
      entityId: drive.id,
      targetUrl: drive.officialRegistrationUrl,
      employerName: drive.companyName,
      persistClickEvent: true,
    });

  return (
    <article className="group flex flex-col gap-4 rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-orange-50 p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
      <div className="flex items-start gap-3">
        <CompanyLogo src={drive.companyLogo} name={drive.companyName} size="sm" />
        <div className="min-w-0">
          <p className="line-clamp-1 font-display text-sm font-bold text-slate-900">{drive.title}</p>
          <p className="mt-0.5 text-xs text-slate-500">{drive.companyName}</p>
        </div>
        <Badge variant="accent" className="ml-auto shrink-0">{drive.rolesCount} Roles</Badge>
      </div>

      <p className="text-xs leading-relaxed text-slate-600">{drive.description}</p>

      <div className="flex flex-wrap gap-2 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1">
          <Calendar className="h-3.5 w-3.5 text-amber-600" />
          {new Date(drive.driveDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
        </span>
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5 text-amber-600" />{drive.locations.join(', ')}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {drive.eligibleBatches.map((b) => (
          <span key={b} className="rounded-md bg-amber-100 px-2 py-0.5 text-[0.65rem] font-semibold text-amber-800">{b}</span>
        ))}
      </div>

      <Button variant="accent" size="sm" onClick={onView} className="mt-auto w-full">
        Register on Official Site <ExternalLink className="h-3.5 w-3.5" />
      </Button>
    </article>
  );
}

/* ── Benefit card ─────────────────────────────────────────────────────── */
function BenefitCard({ benefit }: { benefit: (typeof PLATFORM_BENEFITS)[0] }) {
  const Icon = benefit.icon;
  return (
    <div className="group flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg">
      <span className={cn('flex h-11 w-11 items-center justify-center rounded-xl', benefit.bg)}>
        <Icon className={cn('h-5 w-5', benefit.color)} />
      </span>
      <div>
        <h3 className="font-display text-sm font-bold text-slate-900">{benefit.title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">{benefit.desc}</p>
      </div>
    </div>
  );
}

/* ── Job alert section ────────────────────────────────────────────────── */
function JobAlertSection() {
  const { categories } = useJobCategories();
  const [email,         setEmail]         = useState('');
  const [alertCategory, setAlertCategory] = useState('');
  const [submitted,     setSubmitted]     = useState(false);
  const [loading,       setLoading]       = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
      toast.error('Please enter a valid email address.');
      emailRef.current?.focus();
      return;
    }
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
      toast.success('Job alert registered! (Demo — no email is actually sent.)');
    }, 900);
  };

  return (
    <section className="bg-[#F8FAFC] py-16" aria-label="Job alerts">
      <Container narrow>
        <div className="relative overflow-hidden rounded-3xl border border-indigo-100 bg-white p-8 shadow-sm sm:p-10">
          <div className="pointer-events-none absolute right-0 top-0 h-48 w-48 -translate-y-1/2 translate-x-1/2 rounded-full bg-indigo-50 blur-3xl" aria-hidden="true" />

          <div className="relative">
            <div className="mb-6 flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-[#3730A3]">
                <Bell className="h-6 w-6" />
              </span>
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-900">Get Job Alerts</h2>
                <p className="text-sm text-slate-500">Stay updated on the latest opportunities in your field.</p>
              </div>
            </div>

            {submitted ? (
              <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4">
                <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
                <div>
                  <p className="font-semibold text-emerald-800">You're on the list!</p>
                  <p className="text-sm text-emerald-700">This is a demo form — no actual alert has been scheduled.</p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4 sm:flex-row sm:items-end" noValidate>
                <div className="flex-1">
                  <label htmlFor="alert-email" className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Bell className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      ref={emailRef}
                      id="alert-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      required
                      className="h-10 w-full rounded-xl border-[1.5px] border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-[#3730A3] focus:outline-none focus:ring-[3px] focus:ring-[#3730A3]/10"
                    />
                  </div>
                </div>

                <div className="flex-1">
                  <label htmlFor="alert-category" className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Preferred Category
                  </label>
                  <div className="relative">
                    <Briefcase className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <select
                      id="alert-category"
                      value={alertCategory}
                      onChange={(e) => setAlertCategory(e.target.value)}
                      className="h-10 w-full appearance-none rounded-xl border-[1.5px] border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-700 transition-all focus:border-[#3730A3] focus:outline-none focus:ring-[3px] focus:ring-[#3730A3]/10"
                    >
                      <option value="">All Categories</option>
                      {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>

                <Button type="submit" variant="primary" size="md" loading={loading} className="shrink-0">
                  <Bell className="h-4 w-4" />
                  Subscribe
                </Button>
              </form>
            )}

            <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-400">
              <Info className="h-3.5 w-3.5" />
              Demo only — no personal data is collected or emails sent.
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   MAIN PAGE
══════════════════════════════════════════════════════════════════════════ */

export default function HomePage() {
  const { categories } = useJobCategories();
  const [placementAds, setPlacementAds] = useState<PromotionalAd[]>([]);
  const [placementAdsLoadError, setPlacementAdsLoadError] = useState(false);
  const [walkIns, setWalkIns] = useState<WalkInInterview[]>([]);
  const [walkInsLoadError, setWalkInsLoadError] = useState(false);
  const [internships, setInternships] = useState<Internship[]>([]);
  const [internshipsLoadError, setInternshipsLoadError] = useState(false);
  const [drives, setDrives] = useState<RecruitmentDrive[]>([]);
  const [drivesLoadError, setDrivesLoadError] = useState(false);
  const featuredJobs = MOCK_JOBS.filter((j) => j.isFeatured).slice(0, 6);
  const sortedJobs = getSortedJobs();
  const latestJobs   = sortedJobs.slice(0, 8);
  const heroBannerAds = placementAds.filter((ad) => ad.placement === 'hero-banner');
  const feedAds = placementAds.filter((ad) => ad.placement !== 'hero-banner');

  useEffect(() => {
    let active = true;
    apiClient.get<{ items: PromotionalAd[] }>('/advertisements/promotional-ads')
      .then(({ data }) => {
        if (active) setPlacementAds(data.items);
      })
      .catch((error: unknown) => {
        console.error('Unable to load public placement advertisements.', error);
        if (active) setPlacementAdsLoadError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    apiClient.get<{ items: Internship[] }>('/internships')
      .then(({ data }) => {
        if (active) setInternships(data.items);
      })
      .catch((error: unknown) => {
        console.error('Unable to load public internships.', error);
        if (active) setInternshipsLoadError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    apiClient.get<{ items: RecruitmentDrive[] }>('/recruitment-drives')
      .then(({ data }) => {
        if (active) setDrives(data.items);
      })
      .catch((error: unknown) => {
        console.error('Unable to load public recruitment drives.', error);
        if (active) setDrivesLoadError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    apiClient.get<{ items: WalkInInterview[] }>('/walk-ins')
      .then(({ data }) => {
        if (active) setWalkIns(data.items);
      })
      .catch((error: unknown) => {
        console.error('Unable to load public walk-in interviews.', error);
        if (active) setWalkInsLoadError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>

      {/* ══ 1. HERO ════════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-50 via-white to-purple-50" aria-label="Hero — job search">
        {/* Animated gradient orbs background */}
        <div className="pointer-events-none absolute inset-0 -z-0">
          <div className="absolute top-20 left-10 h-72 w-72 rounded-full bg-gradient-to-br from-indigo-200 to-purple-200 opacity-30 blur-3xl animate-pulse" style={{ animationDuration: '4s' }} />
          <div className="absolute bottom-20 right-10 h-80 w-80 rounded-full bg-gradient-to-br from-pink-200 to-orange-200 opacity-25 blur-3xl animate-pulse" style={{ animationDuration: '5s', animationDelay: '1s' }} />
          <div className="absolute top-1/2 left-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-blue-200 to-cyan-200 opacity-20 blur-3xl animate-pulse" style={{ animationDuration: '6s', animationDelay: '2s' }} />
        </div>
        
        {/* Dot-grid pattern overlay */}
        <div
          className="pointer-events-none absolute inset-0 -z-0 opacity-[0.03]"
          style={{ backgroundImage: 'radial-gradient(circle, #4f46e5 1px, transparent 1px)', backgroundSize: '32px 32px' }}
          aria-hidden="true"
        />

        <Container className="relative pb-20 pt-16 sm:pb-28 sm:pt-24">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-16">

            {/* Left: copy + search */}
            <div className="relative z-10">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white/80 backdrop-blur-md px-4 py-2 shadow-lg shadow-indigo-500/10 text-xs font-semibold text-indigo-700">
                <Sparkles className="h-4 w-4 text-indigo-500" />
                100% Free · Direct Employer Redirects · No Registration
              </div>

              <h1 className="font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.5rem] lg:leading-[1.1]">
                Find Your Next{' '}
                <span className="relative inline-block">
                  <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                    Dream Job
                  </span>
                  <svg
                    className="absolute -bottom-2 left-0 w-full"
                    viewBox="0 0 200 12"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path d="M0,8 Q50,2 100,8 Q150,14 200,8" fill="none" stroke="url(#grad1)" strokeWidth="3" strokeLinecap="round" />
                    <defs>
                      <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#4f46e5" />
                        <stop offset="50%" stopColor="#9333ea" />
                        <stop offset="100%" stopColor="#ec4899" />
                      </linearGradient>
                    </defs>
                  </svg>
                </span>
                {' '}Today!
              </h1>

              <p className="mt-6 text-base leading-relaxed text-slate-600 sm:text-lg">
                Discover thousands of verified job opportunities from top companies. Connect with your dream employer and take the next big step in your career journey.
              </p>

              <div className="mt-8">
                <HeroSearchBar />
              </div>

              <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
                <Link to={ROUTES.JOBS}>
                  <button className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 transition-all hover:from-indigo-700 hover:to-purple-700 hover:shadow-xl hover:scale-105">
                    <Zap className="h-4 w-4" /> Explore All Jobs
                  </button>
                </Link>
                <Link to={ROUTES.INTERNSHIPS}>
                  <button className="flex items-center gap-2 rounded-xl border-2 border-slate-200 bg-white px-6 py-3 text-sm font-bold text-slate-700 transition-all hover:border-indigo-300 hover:bg-indigo-50">
                    Browse Internships <ArrowRight className="h-4 w-4" />
                  </button>
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap gap-5 text-xs text-slate-500">
                <span className="inline-flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  </span>
                  <span className="font-semibold">Verified Employers</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100">
                    <ExternalLink className="h-4 w-4 text-indigo-600" />
                  </span>
                  <span className="font-semibold">Official Links</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100">
                    <Star className="h-4 w-4 text-amber-600" />
                  </span>
                  <span className="font-semibold">{MOCK_JOBS.length}+ Live Jobs</span>
                </span>
              </div>
            </div>

            {/* Right: Illustration + live preview */}
            <div className="relative hidden lg:block">
              {/* Main Illustration */}
              <div className="relative mx-auto w-full max-w-lg">
                {/* Decorative background card */}
                <div className="absolute inset-0 -rotate-3 rounded-3xl bg-gradient-to-br from-indigo-100 to-purple-100 opacity-50 blur-2xl" />
                
                {/* SVG Illustration */}
                <svg viewBox="0 0 500 500" className="relative z-10 drop-shadow-2xl" xmlns="http://www.w3.org/2000/svg">
                  {/* Background circle */}
                  <circle cx="250" cy="250" r="200" fill="url(#bgGrad)" opacity="0.1"/>
                  
                  {/* Main character - person at laptop */}
                  <g transform="translate(150, 180)">
                    {/* Desk */}
                    <rect x="0" y="150" width="200" height="10" rx="5" fill="#94a3b8"/>
                    <rect x="20" y="160" width="160" height="80" rx="8" fill="#cbd5e1"/>
                    
                    {/* Laptop */}
                    <rect x="60" y="90" width="80" height="60" rx="4" fill="#4f46e5"/>
                    <rect x="65" y="95" width="70" height="50" rx="2" fill="#eef2ff"/>
                    {/* Screen content - job listings */}
                    <rect x="70" y="100" width="60" height="8" rx="2" fill="#c7d2fe"/>
                    <rect x="70" y="112" width="60" height="8" rx="2" fill="#c7d2fe"/>
                    <rect x="70" y="124" width="40" height="8" rx="2" fill="#a5b4fc"/>
                    
                    {/* Person head */}
                    <circle cx="100" cy="60" r="20" fill="#fbbf24"/>
                    <circle cx="100" cy="65" r="18" fill="#fde68a"/>
                    
                    {/* Body */}
                    <ellipse cx="100" cy="110" rx="25" ry="35" fill="#6366f1"/>
                    
                    {/* Arms */}
                    <ellipse cx="75" cy="100" rx="8" ry="25" fill="#6366f1" transform="rotate(-20 75 100)"/>
                    <ellipse cx="125" cy="100" rx="8" ry="25" fill="#6366f1" transform="rotate(20 125 100)"/>
                  </g>
                  
                  {/* Floating elements - job cards */}
                  <g opacity="0.9">
                    {/* Card 1 - top right */}
                    <rect x="350" y="80" width="120" height="60" rx="8" fill="white" filter="url(#shadow)"/>
                    <circle cx="375" cy="100" r="12" fill="#6366f1"/>
                    <rect x="395" y="95" width="60" height="6" rx="3" fill="#c7d2fe"/>
                    <rect x="395" y="108" width="40" height="4" rx="2" fill="#e0e7ff"/>
                    <rect x="360" y="122" width="30" height="12" rx="6" fill="#dcfce7"/>
                    <text x="368" y="131" fontSize="8" fill="#047857" fontWeight="bold">NEW</text>
                    
                    {/* Card 2 - left */}
                    <rect x="30" y="200" width="110" height="55" rx="8" fill="white" filter="url(#shadow)"/>
                    <circle cx="52" cy="218" r="10" fill="#ec4899"/>
                    <rect x="68" y="213" width="55" height="5" rx="2" fill="#f9a8d4"/>
                    <rect x="68" y="223" width="40" height="4" rx="2" fill="#fce7f3"/>
                    <rect x="40" y="238" width="28" height="10" rx="5" fill="#fef3c7"/>
                    <text x="44" y="246" fontSize="7" fill="#92400e" fontWeight="bold">HOT</text>
                    
                    {/* Card 3 - bottom right */}
                    <rect x="360" y="320" width="115" height="58" rx="8" fill="white" filter="url(#shadow)"/>
                    <circle cx="383" cy="339" r="11" fill="#10b981"/>
                    <rect x="400" y="334" width="58" height="5" rx="2" fill="#6ee7b7"/>
                    <rect x="400" y="345" width="45" height="4" rx="2" fill="#d1fae5"/>
                    <rect x="368" y="358" width="32" height="11" rx="5" fill="#dbeafe"/>
                    <text x="372" y="366" fontSize="7" fill="#1e40af" fontWeight="bold">APPLY</text>
                  </g>
                  
                  {/* Sparkles/stars */}
                  <g fill="#fbbf24" opacity="0.6">
                    <circle cx="80" cy="100" r="3"/>
                    <circle cx="420" cy="150" r="4"/>
                    <circle cx="100" cy="380" r="3"/>
                    <circle cx="440" cy="380" r="3"/>
                    <polygon points="380,50 382,56 388,56 383,60 385,66 380,62 375,66 377,60 372,56 378,56" fill="#f59e0b"/>
                    <polygon points="130,420 132,425 137,425 133,428 135,433 130,430 125,433 127,428 123,425 128,425" fill="#f59e0b"/>
                  </g>
                  
                  {/* Gradients and filters */}
                  <defs>
                    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#4f46e5"/>
                      <stop offset="50%" stopColor="#9333ea"/>
                      <stop offset="100%" stopColor="#ec4899"/>
                    </linearGradient>
                    <filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
                      <feDropShadow dx="0" dy="4" stdDeviation="8" floodColor="#000" floodOpacity="0.1"/>
                    </filter>
                  </defs>
                </svg>

                {/* Floating job preview cards */}
                <div className="absolute -bottom-8 left-0 right-0 z-20">
                  <div className="mx-auto max-w-sm rounded-2xl border border-slate-200 bg-white/95 backdrop-blur-md p-5 shadow-xl">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="font-display text-sm font-bold text-slate-900">🔥 Trending Now</span>
                      <span className="flex items-center gap-1.5 rounded-full bg-green-100 px-2.5 py-1 text-[0.65rem] font-bold text-green-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
                        LIVE
                      </span>
                    </div>
                    {sortedJobs.slice(0, 3).map((job, idx) => (
                      <div key={job.id} className="mb-2.5 flex items-center gap-3 rounded-xl bg-gradient-to-r from-slate-50 to-indigo-50 p-3 last:mb-0 hover:from-indigo-50 hover:to-purple-50 transition-all">
                        <CompanyLogo src={job.companyLogo} name={job.companyName} size="xs" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-slate-900">{job.title}</p>
                          <p className="text-[0.65rem] text-slate-500">{job.companyName}</p>
                        </div>
                        {idx === 0 && (
                          <span className="shrink-0 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-600 px-2 py-1 text-[0.6rem] font-bold text-white shadow-md">
                            HOT
                          </span>
                        )}
                      </div>
                    ))}
                    <Link
                      to={ROUTES.JOBS}
                      className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 py-2.5 text-xs font-bold text-white transition-all hover:from-indigo-700 hover:to-purple-700"
                    >
                      View All {MOCK_JOBS.length}+ Jobs <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Container>

        {/* Decorative wave divider */}
        <div className="absolute bottom-0 left-0 right-0 h-16 overflow-hidden" aria-hidden="true">
          <svg viewBox="0 0 1440 60" preserveAspectRatio="none" className="h-full w-full">
            <path d="M0,30 C360,50 1080,10 1440,30 L1440,60 L0,60 Z" fill="white" opacity="0.5"/>
            <path d="M0,40 C360,20 1080,50 1440,40 L1440,60 L0,60 Z" fill="#F8FAFC"/>
          </svg>
        </div>
      </section>

      {heroBannerAds.length > 0 && (
        <section className="bg-white py-6 sm:py-8" aria-label="Sponsored advertisements">
          <Container className="space-y-4">
            {heroBannerAds.map((ad) => <HeroPlacementAd key={ad.id} ad={ad} />)}
          </Container>
        </section>
      )}

      {/* ══ 2. STATS ═══════════════════════════════════════════════════ */}
      <StatsStrip />

      {/* ══ 3. POPULAR CATEGORIES ══════════════════════════════════════ */}
      <section className="bg-[#F8FAFC] py-16" aria-label="Job categories">
        <Container>
          <SectionHeading
            eyebrow="Explore by Field"
            title="Popular Job Categories"
            subtitle="Browse curated opportunities across the most in-demand industries."
            action={
              <Link to={ROUTES.JOBS} className="inline-flex items-center gap-1 text-sm font-semibold text-[#3730A3] transition-colors hover:text-[#312E81]">
                All categories <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {categories.map((cat) => <CategoryCard key={cat} category={cat} />)}
          </div>
        </Container>
      </section>

      {/* ══ 4. FEATURED JOBS ═══════════════════════════════════════════ */}
      <section className="bg-white py-16" aria-label="Featured jobs">
        <Container>
          <SectionHeading
            eyebrow="Hand-Picked"
            title="Featured Job Advertisements"
            subtitle="Top opportunities from leading companies actively hiring right now."
            action={
              <Link to={ROUTES.JOBS}>
                <Button variant="outline" size="sm">View All Jobs <ArrowRight className="h-4 w-4" /></Button>
              </Link>
            }
          />
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {featuredJobs.map((job) => <FeaturedJobCard key={job.id} job={job} />)}
          </div>
          <div className="mt-8 text-center">
            <Link to={ROUTES.JOBS}>
              <Button variant="primary" size="lg">
                Browse All {MOCK_JOBS.length} Job Advertisements <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
          </div>
        </Container>
      </section>

      {/* ══ 5. LATEST JOBS ═════════════════════════════════════════════ */}
      <section className="bg-[#F8FAFC] py-16" aria-label="Latest jobs">
        <Container>
          <SectionHeading
            eyebrow="Just Posted"
            title="Latest Job Opportunities"
            subtitle="Sorted by most recently published — apply before the deadline."
            action={
              <Link to={ROUTES.JOBS}>
                <Button variant="outline" size="sm">View All <ArrowRight className="h-4 w-4" /></Button>
              </Link>
            }
          />
          <div className="mt-7 flex flex-col gap-3">
            {latestJobs.map((job) => <LatestJobRow key={job.id} job={job} />)}
          </div>
          <div className="mt-6 text-center">
            <Link to={ROUTES.JOBS}>
              <Button variant="outline" size="sm">See All Listings <ArrowRight className="h-4 w-4" /></Button>
            </Link>
          </div>
        </Container>
      </section>

      {/* ══ 6. TOP HIRING COMPANIES ════════════════════════════════════ */}
      <section className="bg-white py-16" aria-label="Hiring companies">
        <Container>
          <SectionHeading
            eyebrow="Trusted Partners"
            title="Top Hiring Companies"
            subtitle="Organisations publishing verified job advertisements on Digital Ads."
            action={
              <Link to={ROUTES.COMPANIES}>
                <Button variant="outline" size="sm">All Companies <ArrowRight className="h-4 w-4" /></Button>
              </Link>
            }
          />
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {MOCK_COMPANIES.map((company) => <CompanyCard key={company.id} company={company} />)}
          </div>
        </Container>
      </section>

      {/* ══ 7. INTERNSHIPS ═════════════════════════════════════════════ */}
      <section className="bg-[#F8FAFC] py-16" aria-label="Internship opportunities">
        <Container>
          <SectionHeading
            eyebrow="Early Career"
            title="Start Your Career with the Right Internship"
            subtitle="Explore internship opportunities, gain practical experience and develop industry-ready skills."
            action={
              <Link to={ROUTES.INTERNSHIPS}>
                <Button variant="outline" size="sm">All Internships <ArrowRight className="h-4 w-4" /></Button>
              </Link>
            }
          />
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {internships
              .filter((internship) => new Date(internship.applicationDeadline) >= new Date())
              .slice(0, 3)
              .map((intern) => <InternshipCard key={intern.id} intern={intern} />)}
          </div>
          {internshipsLoadError && (
            <p className="mt-4 text-center text-sm text-rose-600" role="status">
              Internship opportunities could not be loaded. Please try again later.
            </p>
          )}
          <div className="mt-6 text-center">
            <Link to={ROUTES.INTERNSHIPS}>
              <Button variant="primary" size="md">
                <GraduationCap className="h-4 w-4" /> Explore All Internships
              </Button>
            </Link>
          </div>
        </Container>
      </section>

      {/* ══ 8. WALK-IN INTERVIEWS ══════════════════════════════════════ */}
      <section className="bg-white py-16" aria-label="Walk-in interviews">
        <Container>
          <SectionHeading
            eyebrow="In-Person Events"
            title="Upcoming Walk-in Interviews"
            subtitle="Attend in-person interview drives at leading companies across India."
            action={
              <Link to={ROUTES.WALK_INS}>
                <Button variant="outline" size="sm">All Walk-ins <ArrowRight className="h-4 w-4" /></Button>
              </Link>
            }
          />
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {walkIns
              .filter((walkIn) => walkIn.interviewDate >= new Date().toISOString().slice(0, 10))
              .slice(0, 4)
              .map((walkIn) => <WalkInCard key={walkIn.id} walkIn={walkIn} />)}
          </div>
          {walkInsLoadError && (
            <p className="mt-4 text-center text-sm text-rose-600" role="status">
              Walk-in interviews could not be loaded. Please try again later.
            </p>
          )}
          <div className="mt-6 text-center">
            <Link to={ROUTES.WALK_INS}>
              <Button variant="outline" size="sm">View All Walk-in Drives <ArrowRight className="h-4 w-4" /></Button>
            </Link>
          </div>
        </Container>
      </section>

      {/* ══ 9. HIRING CAMPAIGNS ════════════════════════════════════════ */}
      <section className="bg-[#F8FAFC] py-16" aria-label="Hiring campaigns">
        <Container>
          <SectionHeading
            eyebrow="Active Campaigns"
            title="Hiring Campaigns & Recruitment Drives"
            subtitle="Large-scale bulk hiring, campus recruitment, and urgent hiring announcements."
          />
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {placementAdsLoadError && (
              <p role="alert" className="text-sm text-slate-500">Placement advertisements are temporarily unavailable.</p>
            )}
            {feedAds.map((ad) => <PromoAdCard key={ad.id} ad={ad} />)}
          </div>

          {drives.length > 0 && (
            <div className="mt-10">
              <h3 className="mb-5 font-display text-xl font-bold text-slate-900">Upcoming Recruitment Drives</h3>
              <div className="grid gap-5 md:grid-cols-2">
                {drives
                  .filter((drive) => drive.driveDate >= new Date().toISOString().slice(0, 10))
                  .map((drive) => <DriveCard key={drive.id} drive={drive} />)}
              </div>
            </div>
          )}
          {drivesLoadError && (
            <p className="mt-4 text-sm text-rose-600" role="status">
              Recruitment drives could not be loaded. Please try again later.
            </p>
          )}
        </Container>
      </section>

      {/* ══ 10. WHY DIGITAL ADS ════════════════════════════════════════ */}
      <section className="bg-white py-16" aria-label="Platform benefits">
        <Container>
          <SectionHeading
            eyebrow="Why Choose Us"
            title="Why Digital Ads?"
            subtitle="Transparent job discovery for job seekers, with direct access to verified opportunities."
            align="center"
          />
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PLATFORM_BENEFITS.map((b) => <BenefitCard key={b.title} benefit={b} />)}
          </div>
        </Container>
      </section>

      {/* ══ 11. JOB ALERTS ═════════════════════════════════════════════ */}
      <JobAlertSection />

      {/* ══ 12. FINAL CTA ══════════════════════════════════════════════ */}
      <section
        className="relative overflow-hidden bg-gradient-to-br from-[#3730A3] via-[#4338CA] to-[#2563EB] py-20"
        aria-label="Call to action"
      >
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute -left-16 -top-16 h-64 w-64 rounded-full bg-white/5 blur-3xl" />
          <div className="absolute -bottom-16 -right-16 h-64 w-64 rounded-full bg-orange-500/10 blur-3xl" />
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '28px 28px' }}
          />
        </div>

        <Container className="relative">
          <div className="mx-auto max-w-2xl text-center">
            <Badge className="mb-6 border-white/20 bg-white/10 text-white">
              <Sparkles className="h-3.5 w-3.5" /> Free to explore
            </Badge>

            <h2 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Your Next Opportunity Is{' '}
              <span className="text-orange-300">Just a Search Away.</span>
            </h2>

            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-indigo-200">
              Explore job opportunities and apply through our online application form.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to={ROUTES.JOBS}>
                <Button
                  size="xl"
                  className="w-full border-0 bg-white text-[#3730A3] shadow-xl hover:bg-indigo-50 sm:w-auto"
                >
                  <Zap className="h-5 w-5" /> Explore Jobs
                </Button>
              </Link>
              <Link to={ROUTES.INTERNSHIPS}>
                <Button
                  variant="outline"
                  size="xl"
                  className="w-full border-white/30 text-white hover:border-white/60 hover:bg-white/10 sm:w-auto"
                >
                  Browse Internships <ArrowRight className="h-5 w-5" />
                </Button>
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-5 text-sm text-indigo-300">
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-400" />Free Forever</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-400" />Verified Listings</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-400" />Direct Apply Links</span>
            </div>
          </div>
        </Container>
      </section>

    </div>
  );
}
