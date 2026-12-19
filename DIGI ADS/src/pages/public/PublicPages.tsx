import { useMemo, useState, useCallback, useEffect } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { ShareJobButton } from '@/components/public/ShareJobButton';
import { SaveJobButton } from '@/components/public/SaveJobButton';
import { RelatedJobs } from '@/components/public/RelatedJobs';
import { ExternalRedirectDialog } from '@/components/public/ExternalRedirectDialog';
import { isValidExternalUrl, recordExternalClick } from '@/services/clickTrackingService';
import { updateMetaTags, cleanupMetaTags } from '@/utils/seo';
import { 
  ExternalLink, 
  MapPin, 
  Calendar, 
  Building2, 
  ArrowLeft,
  SlidersHorizontal,
  Search,
  Briefcase,
  Clock,
  IndianRupee,
  Filter,
  X,
  TrendingUp,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Shield,
  Zap,
  Target,
  Eye,
  CheckCircle,
  AlertTriangle,
  Globe,
  Users,
  Award,
  Star,
  SortAsc,
  Tag,
  Megaphone,
} from 'lucide-react';
import { ROUTES } from '@/constants';
import { useJobCategories } from '@/context/JobCategoriesContext';
import { JobCard } from '@/components/public/JobCard';
import { GoogleFormApplyLink } from '@/components/public/GoogleFormApplyLink';
import { InternshipCard } from '@/components/public/InternshipCard';
import { WalkInCard } from '@/components/public/WalkInCard';
import { CampaignCard } from '@/components/public/CampaignCard';
import { AdvertisementCard } from '@/components/public/AdvertisementCard';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SmartSearchInput } from '@/components/public/SmartSearchInput';
import { SalaryRangeSlider } from '@/components/ui/SalaryRangeSlider';
import { MultiSelectCheckbox } from '@/components/ui/MultiSelectCheckbox';
import { CompanySearchBar } from '@/components/public/CompanySearchBar';
import { CompanyCard } from '@/components/public/CompanyCard';
import { CompanyFilterSidebar, type CompanyHiringStatus } from '@/components/public/CompanyFilterSidebar';
import { handleExternalApplicationRedirect } from '@/services/clickTrackingService';
import { apiClient } from '@/api/client';
import type { Company, Internship, JobAdvertisement, PromotionalAd, PromotionalAdvertisement, RecruitmentCampaign, RecruitmentDrive, WalkInInterview } from '@/types';
import {
  matchesExperience,
  matchesSalary,
  getDaysSincePosted,
  hasActiveDeadline,
  extractLocations,
} from '@/utils/jobSearchUtils';

export function BrowseJobsPage() {
  const { categories } = useJobCategories();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [publishedJobs, setPublishedJobs] = useState<JobAdvertisement[]>([]);
  const [isJobsLoading, setIsJobsLoading] = useState(true);
  const [jobsLoadError, setJobsLoadError] = useState(false);
  const [jobsReloadKey, setJobsReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsJobsLoading(true);
    setJobsLoadError(false);

    apiClient.get<{ items: JobAdvertisement[] }>('/jobs')
      .then(({ data }) => {
        if (active) setPublishedJobs(data.items);
      })
      .catch((error: unknown) => {
        console.error('Unable to load public job listings.', error);
        if (active) {
          setPublishedJobs([]);
          setJobsLoadError(true);
        }
      })
      .finally(() => {
        if (active) setIsJobsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [jobsReloadKey]);
  
  // Parse URL params - support multi-select for locations, categories, employment types, work modes
  const urlSearch = searchParams.get('q') || searchParams.get('search') || '';
  const urlLocations = searchParams.get('locations')?.split(',').filter(Boolean) || [];
  const urlCategories = searchParams.get('categories')?.split(',').filter(Boolean) || [];
  const urlEmploymentTypes = searchParams.get('employmentTypes')?.split(',').filter(Boolean) || [];
  const urlWorkModes = searchParams.get('workModes')?.split(',').filter(Boolean) || [];
  const urlExperience = searchParams.get('experience') || '';
  const urlMinSalary = parseInt(searchParams.get('minSalary') || '0', 10);
  const urlMaxSalary = parseInt(searchParams.get('maxSalary') || '50', 10);
  const urlFeaturedOnly = searchParams.get('featuredOnly') === 'true';
  const urlFreshersOnly = searchParams.get('freshersOnly') === 'true';
  const urlVerifiedOnly = searchParams.get('verifiedOnly') === 'true';
  const urlWithSalary = searchParams.get('withSalary') === 'true';
  const urlActiveDeadline = searchParams.get('activeDeadline') === 'true';
  const urlDateFilter = searchParams.get('datePosted') || '';
  const urlSort = searchParams.get('sort') || 'relevant';
  const urlPage = parseInt(searchParams.get('page') || '1', 10);
  
  const ITEMS_PER_PAGE = 12;
  
  // Helper to update filters
  const updateFilters = useCallback((updates: Record<string, string | string[] | boolean | number>) => {
    const newParams = new URLSearchParams(searchParams);
    
    Object.entries(updates).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        if (value.length > 0) {
          newParams.set(key, value.join(','));
        } else {
          newParams.delete(key);
        }
      } else if (value === '' || value === false || value === 0) {
        newParams.delete(key);
      } else {
        newParams.set(key, String(value));
      }
    });
    
    // Reset to page 1 when filters change (except when updating page itself)
    if (!('page' in updates)) {
      newParams.set('page', '1');
    }
    
    setSearchParams(newParams);
  }, [searchParams, setSearchParams]);
  
  const clearAllFilters = useCallback(() => {
    setSearchParams({});
  }, [setSearchParams]);
  
  // Handle search
  const handleSearch = useCallback((query: string) => {
    updateFilters({ q: query });
  }, [updateFilters]);
  
  // Extract available options from published jobs
  const availableLocations = useMemo(() => {
    const locs = extractLocations(publishedJobs);
    // Add work mode options
    return ['Remote', 'Hybrid', ...locs];
  }, [publishedJobs]);
  
  // Filter and sort jobs
  const { filteredJobs, totalJobs, categoryCounts } = useMemo(() => {
    let filtered = publishedJobs.filter((job) => {
      // Search query
      if (urlSearch) {
        const searchLower = urlSearch.toLowerCase();
        const matchesSearch =
          job.title.toLowerCase().includes(searchLower) ||
          job.companyName.toLowerCase().includes(searchLower) ||
          job.location.toLowerCase().includes(searchLower) ||
          job.category.toLowerCase().includes(searchLower) ||
          job.requiredSkills.some(skill => skill.toLowerCase().includes(searchLower));
        if (!matchesSearch) return false;
      }
      
      // Multi-location filter
      if (urlLocations.length > 0) {
        const matchesLocation = urlLocations.some(loc => {
          if (loc === 'Remote') {
            return job.workMode === 'Remote';
          } else if (loc === 'Hybrid') {
            return job.workMode === 'Hybrid';
          } else {
            return job.location.includes(loc);
          }
        });
        if (!matchesLocation) return false;
      }
      
      // Multi-category filter
      if (urlCategories.length > 0 && !urlCategories.includes(job.category)) {
        return false;
      }
      
      // Multi-employment type filter
      if (urlEmploymentTypes.length > 0 && !urlEmploymentTypes.includes(job.employmentType)) {
        return false;
      }
      
      // Multi-work mode filter
      if (urlWorkModes.length > 0 && !urlWorkModes.includes(job.workMode)) {
        return false;
      }
      
      // Experience filter using utility
      if (urlExperience && !matchesExperience(job, urlExperience)) {
        return false;
      }
      
      // Freshers only
      if (urlFreshersOnly && !matchesExperience(job, 'Fresher')) {
        return false;
      }
      
      // Salary filter using utility
      const minSal = urlMinSalary > 0 ? urlMinSalary : null;
      const maxSal = urlMaxSalary < 50 ? urlMaxSalary : null;
      if (!matchesSalary(job, minSal, maxSal)) {
        return false;
      }
      
      // With salary info filter
      if (urlWithSalary && !job.salaryRange.match(/\d+/)) {
        return false;
      }
      
      // Featured filter
      if (urlFeaturedOnly && !job.isFeatured) {
        return false;
      }
      
      // Verified companies only (check if company exists in MOCK_COMPANIES and is verified)
      if (urlVerifiedOnly) {
        if (!job.companyIsVerified) return false;
      }
      
      // Active deadline filter
      if (urlActiveDeadline && !hasActiveDeadline(job)) {
        return false;
      }
      
      // Date posted filter
      if (urlDateFilter) {
        const days = getDaysSincePosted(job.postedDate);
        if (urlDateFilter === 'today' && days > 0) return false;
        if (urlDateFilter === '3days' && days > 3) return false;
        if (urlDateFilter === 'week' && days > 7) return false;
      }
      
      return true;
    });
    
    // Calculate category counts for current filtered results (before category filter applied)
    const counts: Record<string, number> = {};
    categories.forEach(cat => {
      counts[cat] = filtered.filter(j => j.category === cat).length;
    });
    
    // Sorting
    if (urlSort === 'latest') {
      filtered.sort((a, b) => new Date(b.postedDate).getTime() - new Date(a.postedDate).getTime());
    } else if (urlSort === 'oldest') {
      filtered.sort((a, b) => new Date(a.postedDate).getTime() - new Date(b.postedDate).getTime());
    } else if (urlSort === 'salary-high') {
      filtered.sort((a, b) => {
        const aMatch = a.salaryRange.match(/(\d+)/g);
        const bMatch = b.salaryRange.match(/(\d+)/g);
        const aMax = aMatch ? parseInt(aMatch[1] || aMatch[0], 10) : 0;
        const bMax = bMatch ? parseInt(bMatch[1] || bMatch[0], 10) : 0;
        return bMax - aMax;
      });
    } else if (urlSort === 'salary-low') {
      filtered.sort((a, b) => {
        const aMatch = a.salaryRange.match(/(\d+)/g);
        const bMatch = b.salaryRange.match(/(\d+)/g);
        const aMin = aMatch ? parseInt(aMatch[0], 10) : 0;
        const bMin = bMatch ? parseInt(bMatch[0], 10) : 0;
        return aMin - bMin;
      });
    } else if (urlSort === 'most-viewed') {
      filtered.sort((a, b) => b.viewCount - a.viewCount);
    } else if (urlSort === 'featured-first') {
      filtered.sort((a, b) => {
        if (a.isFeatured && !b.isFeatured) return -1;
        if (!a.isFeatured && b.isFeatured) return 1;
        return 0;
      });
    } else {
      // 'relevant' - featured first, then by view count, then by date
      filtered.sort((a, b) => {
        if (a.isFeatured && !b.isFeatured) return -1;
        if (!a.isFeatured && b.isFeatured) return 1;
        if (a.viewCount !== b.viewCount) return b.viewCount - a.viewCount;
        return new Date(b.postedDate).getTime() - new Date(a.postedDate).getTime();
      });
    }
    
    const totalCount = filtered.length;
    
    // Pagination
    const startIndex = (urlPage - 1) * ITEMS_PER_PAGE;
    const paginatedJobs = filtered.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    
    return { filteredJobs: paginatedJobs, totalJobs: totalCount, categoryCounts: counts };
  }, [
    publishedJobs,
    categories,
    urlSearch,
    urlLocations,
    urlCategories,
    urlEmploymentTypes,
    urlWorkModes,
    urlExperience,
    urlMinSalary,
    urlMaxSalary,
    urlFeaturedOnly,
    urlFreshersOnly,
    urlVerifiedOnly,
    urlWithSalary,
    urlActiveDeadline,
    urlDateFilter,
    urlSort,
    urlPage,
  ]);
  
  const totalPages = Math.ceil(totalJobs / ITEMS_PER_PAGE);
  
  // Count active filters
  const activeFilterCount = [
    urlSearch,
    ...urlLocations,
    ...urlCategories,
    ...urlEmploymentTypes,
    ...urlWorkModes,
    urlExperience,
    urlMinSalary > 0 || urlMaxSalary < 50 ? 'salary' : '',
    urlFeaturedOnly ? 'featured' : '',
    urlFreshersOnly ? 'freshers' : '',
    urlVerifiedOnly ? 'verified' : '',
    urlWithSalary ? 'withSalary' : '',
    urlActiveDeadline ? 'activeDeadline' : '',
    urlDateFilter,
  ].filter(Boolean).length;
  
  return (
    <>
      {/* Enhanced Page Header */}
      <div className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 py-16">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4xIj48cGF0aCBkPSJNMzYgMzRjMC0yIDItNCA0LTRzNCAxIDQgMy0yIDQtNCA0LTQtMi00LTR6bTAgMGMyIDAgNCAxIDQgM3MtMiA0LTQgNC00LTItNC00IDItNCA0LTR6bS0yLTJjLTItMi00LTItNC00czItNCA0LTQgNCAxIDQgMy0yIDUtNCA1em0wIDBjMiAwIDQgMiA0IDRzLTIgNC00IDQtNC0yLTQtNCAyLTQgNC00eiIvPjwvZz48L2c+PC9zdmc+')] opacity-30" />
        
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-md px-4 py-1.5 mb-4">
                <TrendingUp className="h-4 w-4 text-white" />
                <span className="text-sm font-medium text-white">Smart Job Discovery</span>
              </div>
              <h1 className="font-display text-4xl font-bold text-white sm:text-5xl">
                Find <span className="text-yellow-300">Your Perfect Role</span>
              </h1>
              <p className="mt-3 text-lg text-indigo-100">
                {totalJobs} {totalJobs === 1 ? 'opportunity' : 'opportunities'} matching your preferences
              </p>
            </div>
            
            {/* Decorative floating badge */}
            <div className="hidden lg:block">
              <div className="relative">
                <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-yellow-400 to-orange-500 opacity-75 blur-xl" />
                <div className="relative rounded-2xl bg-white p-6 shadow-xl">
                  <div className="text-center">
                    <div className="text-4xl font-bold bg-gradient-to-r from-indigo-600 to-pink-600 bg-clip-text text-transparent">
                      {totalJobs}
                    </div>
                    <div className="mt-1 text-xs font-semibold text-slate-600">
                      LIVE JOBS
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Smart Search Bar */}
        <div className="mb-8 lg:mx-auto lg:max-w-3xl">
          <SmartSearchInput
            value={urlSearch}
            onChange={(value) => updateFilters({ q: value })}
            onSearch={handleSearch}
          />
        </div>

        <div className="lg:grid lg:grid-cols-[320px_1fr] lg:gap-8">
          {/* Desktop Sidebar Filters */}
          <aside className="hidden lg:block">
            <div className="sticky top-6 space-y-6">
              <FilterSection
                urlLocations={urlLocations}
                urlCategories={urlCategories}
                urlEmploymentTypes={urlEmploymentTypes}
                urlWorkModes={urlWorkModes}
                urlExperience={urlExperience}
                urlMinSalary={urlMinSalary}
                urlMaxSalary={urlMaxSalary}
                urlFeaturedOnly={urlFeaturedOnly}
                urlFreshersOnly={urlFreshersOnly}
                urlVerifiedOnly={urlVerifiedOnly}
                urlWithSalary={urlWithSalary}
                urlActiveDeadline={urlActiveDeadline}
                urlDateFilter={urlDateFilter}
                updateFilters={updateFilters}
                clearAllFilters={clearAllFilters}
                activeFilterCount={activeFilterCount}
                availableLocations={availableLocations}
                categoryCounts={categoryCounts}
              />
            </div>
          </aside>
          
          {/* Main Content */}
          <main>
            {/* Mobile Filter Button + Sort */}
            <div className="mb-5 flex items-center justify-between gap-4 lg:hidden">
              <button
                onClick={() => setIsFilterDrawerOpen(true)}
                className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition-all hover:bg-indigo-100 active:scale-95"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters
                {activeFilterCount > 0 && (
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>
              
              <select
                value={urlSort}
                onChange={(e) => updateFilters({ sort: e.target.value })}
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="relevant">Most Relevant</option>
                <option value="latest">Latest First</option>
                <option value="oldest">Oldest First</option>
                <option value="salary-high">Salary: High to Low</option>
                <option value="salary-low">Salary: Low to High</option>
                <option value="most-viewed">Most Viewed</option>
                <option value="featured-first">Featured First</option>
              </select>
            </div>
            
            {/* Desktop Sort + Active Filters */}
            <div className="mb-6 hidden items-center justify-between lg:flex">
              <div className="flex flex-wrap items-center gap-2">
                {activeFilterCount > 0 && (
                  <>
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Active:</span>
                    
                    {urlSearch && (
                      <button
                        onClick={() => updateFilters({ q: '', search: '' })}
                        className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-50 to-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-medium text-indigo-700 hover:from-indigo-100 hover:to-violet-100 transition-colors"
                      >
                        <Search className="h-3 w-3" />
                        {urlSearch}
                        <X className="h-3 w-3 ml-0.5 text-indigo-400" />
                      </button>
                    )}
                    
                    {urlLocations.map(loc => (
                      <button
                        key={loc}
                        onClick={() => updateFilters({ locations: urlLocations.filter(l => l !== loc) })}
                        className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 px-3 py-1 text-xs font-medium text-emerald-700 hover:from-emerald-100 hover:to-teal-100 transition-colors"
                      >
                        <MapPin className="h-3 w-3" />
                        {loc}
                        <X className="h-3 w-3 ml-0.5 text-emerald-400" />
                      </button>
                    ))}
                    
                    {urlCategories.map(cat => (
                      <button
                        key={cat}
                        onClick={() => updateFilters({ categories: urlCategories.filter(c => c !== cat) })}
                        className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 px-3 py-1 text-xs font-medium text-orange-700 hover:from-orange-100 hover:to-amber-100 transition-colors"
                      >
                        <Briefcase className="h-3 w-3" />
                        {cat}
                        <X className="h-3 w-3 ml-0.5 text-orange-400" />
                      </button>
                    ))}
                    
                    {urlEmploymentTypes.map(type => (
                      <button
                        key={type}
                        onClick={() => updateFilters({ employmentTypes: urlEmploymentTypes.filter(t => t !== type) })}
                        className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-sky-50 to-blue-50 border border-sky-200 px-3 py-1 text-xs font-medium text-sky-700 hover:from-sky-100 hover:to-blue-100 transition-colors"
                      >
                        {type}
                        <X className="h-3 w-3 ml-0.5 text-sky-400" />
                      </button>
                    ))}
                    
                    {urlWorkModes.map(mode => (
                      <button
                        key={mode}
                        onClick={() => updateFilters({ workModes: urlWorkModes.filter(m => m !== mode) })}
                        className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-purple-50 to-violet-50 border border-purple-200 px-3 py-1 text-xs font-medium text-purple-700 hover:from-purple-100 hover:to-violet-100 transition-colors"
                      >
                        {mode}
                        <X className="h-3 w-3 ml-0.5 text-purple-400" />
                      </button>
                    ))}
                    
                    {urlExperience && (
                      <button
                        onClick={() => updateFilters({ experience: '' })}
                        className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-rose-50 to-pink-50 border border-rose-200 px-3 py-1 text-xs font-medium text-rose-700 hover:from-rose-100 hover:to-pink-100 transition-colors"
                      >
                        {urlExperience === 'Fresher' ? 'Fresher' : `${urlExperience} yrs`}
                        <X className="h-3 w-3 ml-0.5 text-rose-400" />
                      </button>
                    )}
                    
                    {(urlMinSalary > 0 || urlMaxSalary < 50) && (
                      <button
                        onClick={() => updateFilters({ minSalary: 0, maxSalary: 50 })}
                        className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-lime-50 to-green-50 border border-lime-200 px-3 py-1 text-xs font-medium text-lime-700 hover:from-lime-100 hover:to-green-100 transition-colors"
                      >
                        <IndianRupee className="h-3 w-3" />
                        {urlMinSalary}–{urlMaxSalary}L
                        <X className="h-3 w-3 ml-0.5 text-lime-400" />
                      </button>
                    )}
                    
                    {urlFeaturedOnly && (
                      <button
                        onClick={() => updateFilters({ featuredOnly: false })}
                        className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-yellow-50 to-amber-50 border border-yellow-200 px-3 py-1 text-xs font-medium text-yellow-700 hover:from-yellow-100 hover:to-amber-100 transition-colors"
                      >
                        <Sparkles className="h-3 w-3" />
                        Featured
                        <X className="h-3 w-3 ml-0.5 text-yellow-400" />
                      </button>
                    )}
                    
                    {urlFreshersOnly && (
                      <button
                        onClick={() => updateFilters({ freshersOnly: false })}
                        className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-cyan-50 to-sky-50 border border-cyan-200 px-3 py-1 text-xs font-medium text-cyan-700 hover:from-cyan-100 hover:to-sky-100 transition-colors"
                      >
                        <Target className="h-3 w-3" />
                        Freshers
                        <X className="h-3 w-3 ml-0.5 text-cyan-400" />
                      </button>
                    )}
                    
                    {urlVerifiedOnly && (
                      <button
                        onClick={() => updateFilters({ verifiedOnly: false })}
                        className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 px-3 py-1 text-xs font-medium text-green-700 hover:from-green-100 hover:to-emerald-100 transition-colors"
                      >
                        <Shield className="h-3 w-3" />
                        Verified
                        <X className="h-3 w-3 ml-0.5 text-green-400" />
                      </button>
                    )}
                    
                    {urlWithSalary && (
                      <button
                        onClick={() => updateFilters({ withSalary: false })}
                        className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-teal-50 to-cyan-50 border border-teal-200 px-3 py-1 text-xs font-medium text-teal-700 hover:from-teal-100 hover:to-cyan-100 transition-colors"
                      >
                        <IndianRupee className="h-3 w-3" />
                        With Salary
                        <X className="h-3 w-3 ml-0.5 text-teal-400" />
                      </button>
                    )}
                    
                    {urlActiveDeadline && (
                      <button
                        onClick={() => updateFilters({ activeDeadline: false })}
                        className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-red-50 to-rose-50 border border-red-200 px-3 py-1 text-xs font-medium text-red-700 hover:from-red-100 hover:to-rose-100 transition-colors"
                      >
                        <Zap className="h-3 w-3" />
                        Active
                        <X className="h-3 w-3 ml-0.5 text-red-400" />
                      </button>
                    )}
                    
                    {urlDateFilter && (
                      <button
                        onClick={() => updateFilters({ datePosted: '' })}
                        className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-50 to-purple-50 border border-violet-200 px-3 py-1 text-xs font-medium text-violet-700 hover:from-violet-100 hover:to-purple-100 transition-colors"
                      >
                        <Clock className="h-3 w-3" />
                        {urlDateFilter === 'today' ? 'Today' : urlDateFilter === '3days' ? 'Last 3 Days' : 'This Week'}
                        <X className="h-3 w-3 ml-0.5 text-violet-400" />
                      </button>
                    )}
                    
                    <button
                      onClick={clearAllFilters}
                      className="ml-1 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-100 transition-colors"
                    >
                      Clear all
                    </button>
                  </>
                )}
              </div>
              
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-500">Sort:</span>
                <select
                  value={urlSort}
                  onChange={(e) => updateFilters({ sort: e.target.value })}
                  className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="relevant">Most Relevant</option>
                  <option value="latest">Latest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="salary-high">Salary: High to Low</option>
                  <option value="salary-low">Salary: Low to High</option>
                  <option value="most-viewed">Most Viewed</option>
                  <option value="featured-first">Featured First</option>
                </select>
              </div>
            </div>
            
            {/* Job Grid */}
            {isJobsLoading ? (
              <Card className="p-8 text-center">
                <p role="status" className="text-sm text-slate-600">Loading published jobs...</p>
              </Card>
            ) : jobsLoadError ? (
              <Card className="flex items-center justify-between gap-4 p-6">
                <p role="alert" className="text-sm text-rose-700">
                  Job listings could not be loaded. Please check the connection and retry.
                </p>
                <Button type="button" variant="outline" onClick={() => setJobsReloadKey((key) => key + 1)}>
                  Retry
                </Button>
              </Card>
            ) : filteredJobs.length === 0 ? (
              <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-12 text-center shadow-sm">
                {/* Decorative circles */}
                <div className="absolute top-0 right-0 h-32 w-32 rounded-full bg-indigo-100 opacity-50 blur-3xl" />
                <div className="absolute bottom-0 left-0 h-32 w-32 rounded-full bg-purple-100 opacity-50 blur-3xl" />
                
                <div className="relative">
                  <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-indigo-100 to-purple-100">
                    <Search className="h-10 w-10 text-indigo-600" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">No jobs found</h3>
                  <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
                    We couldn't find any jobs matching your criteria. Try adjusting your filters or search terms to discover more opportunities.
                  </p>
                  {activeFilterCount > 0 && (
                    <Button
                      variant="accent"
                      size="lg"
                      className="mt-6"
                      onClick={clearAllFilters}
                    >
                      <Filter className="h-4 w-4" />
                      Clear All Filters
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3">
                  {filteredJobs.map((job) => (
                    <JobCard key={job.id} job={job} />
                  ))}
                </div>
                
                {/* Enhanced Pagination */}
                {totalPages > 1 && (
                  <div className="mt-12 flex items-center justify-center gap-2">
                    <button
                      disabled={urlPage === 1}
                      onClick={() => updateFilters({ page: urlPage - 1 })}
                      className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm transition-all hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Previous
                    </button>
                    
                    <div className="flex items-center gap-1.5">
                      {Array.from({ length: totalPages }, (_, i) => i + 1)
                        .filter((page) => {
                          return (
                            page === 1 ||
                            page === totalPages ||
                            Math.abs(page - urlPage) <= 1
                          );
                        })
                        .map((page, index, array) => {
                          const prevPage = array[index - 1];
                          const showEllipsis = prevPage && page - prevPage > 1;
                          
                          return (
                            <div key={page} className="flex items-center gap-1.5">
                              {showEllipsis && (
                                <span className="px-2 text-slate-400">...</span>
                              )}
                              <button
                                onClick={() => updateFilters({ page })}
                                className={`h-10 min-w-[40px] rounded-xl px-3 text-sm font-semibold transition-all ${
                                  page === urlPage
                                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-500/30 scale-105'
                                    : 'bg-white border border-slate-200 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50'
                                }`}
                              >
                                {page}
                              </button>
                            </div>
                          );
                        })}
                    </div>
                    
                    <button
                      disabled={urlPage === totalPages}
                      onClick={() => updateFilters({ page: urlPage + 1 })}
                      className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm transition-all hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white"
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>
      
      {/* Enhanced Mobile Filter Drawer */}
      {isFilterDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setIsFilterDrawerOpen(false)}
          />
          <div className="absolute bottom-0 left-0 right-0 max-h-[90vh] overflow-y-auto rounded-t-3xl bg-white shadow-2xl">
            {/* Drawer handle */}
            <div className="flex justify-center pt-3 pb-1">
              <div className="h-1 w-10 rounded-full bg-slate-300" />
            </div>
            
            <div className="sticky top-0 z-10 flex items-center justify-between bg-white px-5 pb-4 pt-2">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600">
                  <SlidersHorizontal className="h-4 w-4 text-white" />
                </div>
                <h2 className="text-lg font-bold text-slate-900">Filter Jobs</h2>
                {activeFilterCount > 0 && (
                  <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-bold text-indigo-700">
                    {activeFilterCount}
                  </span>
                )}
              </div>
              <button
                onClick={() => setIsFilterDrawerOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            
            <div className="border-t border-slate-100 px-5 py-5">
              <FilterSection
                urlLocations={urlLocations}
                urlCategories={urlCategories}
                urlEmploymentTypes={urlEmploymentTypes}
                urlWorkModes={urlWorkModes}
                urlExperience={urlExperience}
                urlMinSalary={urlMinSalary}
                urlMaxSalary={urlMaxSalary}
                urlFeaturedOnly={urlFeaturedOnly}
                urlFreshersOnly={urlFreshersOnly}
                urlVerifiedOnly={urlVerifiedOnly}
                urlWithSalary={urlWithSalary}
                urlActiveDeadline={urlActiveDeadline}
                urlDateFilter={urlDateFilter}
                updateFilters={updateFilters}
                clearAllFilters={clearAllFilters}
                activeFilterCount={activeFilterCount}
                availableLocations={availableLocations}
                categoryCounts={categoryCounts}
              />
            </div>
            
            <div className="sticky bottom-0 border-t border-slate-100 bg-white p-5">
              <div className="flex gap-3">
                {activeFilterCount > 0 && (
                  <button
                    onClick={() => { clearAllFilters(); setIsFilterDrawerOpen(false); }}
                    className="flex-1 rounded-xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    Clear All
                  </button>
                )}
                <button
                  onClick={() => setIsFilterDrawerOpen(false)}
                  className="flex-[2] rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 hover:from-indigo-700 hover:to-purple-700 transition-all"
                >
                  Show {totalJobs} {totalJobs === 1 ? 'Result' : 'Results'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Filter Section Component with NEW multi-select interface
interface FilterSectionProps {
  urlLocations: string[];
  urlCategories: string[];
  urlEmploymentTypes: string[];
  urlWorkModes: string[];
  urlExperience: string;
  urlMinSalary: number;
  urlMaxSalary: number;
  urlFeaturedOnly: boolean;
  urlFreshersOnly: boolean;
  urlVerifiedOnly: boolean;
  urlWithSalary: boolean;
  urlActiveDeadline: boolean;
  urlDateFilter: string;
  updateFilters: (updates: Record<string, string | string[] | boolean | number>) => void;
  clearAllFilters: () => void;
  activeFilterCount: number;
  availableLocations: string[];
  categoryCounts: Record<string, number>;
}

function FilterSection({
  urlLocations,
  urlCategories,
  urlEmploymentTypes,
  urlWorkModes,
  urlExperience,
  urlMinSalary,
  urlMaxSalary,
  urlFeaturedOnly,
  urlFreshersOnly,
  urlVerifiedOnly,
  urlWithSalary,
  urlActiveDeadline,
  urlDateFilter,
  updateFilters,
  clearAllFilters,
  activeFilterCount,
  availableLocations,
  categoryCounts,
}: FilterSectionProps) {
  const { categories } = useJobCategories();
  const experienceRanges = ['Fresher', '0-1', '1-3', '3-5', '5-8', '8+'];
  const employmentTypes = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Temporary'];
  const workModes = ['On-site', 'Remote', 'Hybrid'];
  const dateFilters = [
    { value: 'today', label: 'Posted Today' },
    { value: '3days', label: 'Last 3 Days' },
    { value: 'week', label: 'This Week' },
  ];
  
  // Location counts (simplified - could be enhanced with actual counts)
  const locationOptions = availableLocations.map(loc => ({
    value: loc,
    label: loc,
    count: 0, // Could calculate actual counts if needed
  }));
  
  // Category options with counts
  const categoryOptions = categories.map(cat => ({
    value: cat,
    label: cat,
    count: categoryCounts[cat] || 0,
  }));
  
  // Employment type options (simplified counts)
  const employmentTypeOptions = employmentTypes.map(type => ({
    value: type,
    label: type,
    count: 0,
  }));
  
  // Work mode options (simplified counts)
  const workModeOptions = workModes.map(mode => ({
    value: mode,
    label: mode,
    count: 0,
  }));
  
  return (
    <div className="space-y-6">
      {/* Desktop Filter Header with glassmorphism */}
      <div className="hidden lg:block rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/80 to-purple-50/60 backdrop-blur-sm p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-purple-600 shadow-md">
              <Filter className="h-4 w-4 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Filters</h3>
              {activeFilterCount > 0 && (
                <p className="text-xs text-slate-500">{activeFilterCount} active</p>
              )}
            </div>
          </div>
          {activeFilterCount > 0 && (
            <button
              onClick={clearAllFilters}
              className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-indigo-600 shadow-sm hover:bg-indigo-50 transition-colors"
            >
              Clear All
            </button>
          )}
        </div>
      </div>
      
      {/* Clear All (Mobile Only) */}
      {activeFilterCount > 0 && (
        <button
          onClick={clearAllFilters}
          className="w-full lg:hidden rounded-xl border border-red-200 bg-red-50 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-100 transition-colors"
        >
          Clear All Filters ({activeFilterCount})
        </button>
      )}
      
      {/* Multi-Select Location */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
        <label className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
          <MapPin className="h-4 w-4 text-emerald-600" />
          Location
        </label>
        <MultiSelectCheckbox
          options={locationOptions}
          selected={urlLocations}
          onChange={(values) => updateFilters({ locations: values })}
        />
      </div>
      
      {/* Multi-Select Categories */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
        <label className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
          <Briefcase className="h-4 w-4 text-orange-600" />
          Category
        </label>
        <MultiSelectCheckbox
          options={categoryOptions}
          selected={urlCategories}
          onChange={(values) => updateFilters({ categories: values })}
        />
      </div>
      
      {/* Multi-Select Employment Type */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
        <label className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
          <Clock className="h-4 w-4 text-sky-600" />
          Employment Type
        </label>
        <MultiSelectCheckbox
          options={employmentTypeOptions}
          selected={urlEmploymentTypes}
          onChange={(values) => updateFilters({ employmentTypes: values })}
        />
      </div>
      
      {/* Multi-Select Work Mode */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
        <label className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
          <Building2 className="h-4 w-4 text-purple-600" />
          Work Mode
        </label>
        <MultiSelectCheckbox
          options={workModeOptions}
          selected={urlWorkModes}
          onChange={(values) => updateFilters({ workModes: values })}
        />
      </div>
      
      {/* Experience (single-select radio) */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
        <label className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
          <Briefcase className="h-4 w-4 text-rose-600" />
          Experience
        </label>
        <div className="space-y-2.5">
          {experienceRanges.map((exp) => (
            <label key={exp} className="flex items-center gap-2.5 cursor-pointer group">
              <input
                type="radio"
                name="experience"
                checked={urlExperience === exp}
                onChange={() => updateFilters({ experience: urlExperience === exp ? '' : exp })}
                className="h-4 w-4 border-slate-300 text-rose-600 focus:ring-rose-500 transition-all"
              />
              <span className="text-sm font-medium text-slate-700 group-hover:text-rose-700 transition-colors">
                {exp === 'Fresher' ? '👋 Fresher' : `💼 ${exp} years`}
              </span>
            </label>
          ))}
        </div>
      </div>
      
      {/* Salary Range Slider */}
      <div className="rounded-xl border border-slate-200 bg-gradient-to-br from-green-50 to-emerald-50 p-4">
        <label className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
          <IndianRupee className="h-4 w-4 text-green-600" />
          Salary Range (LPA)
        </label>
        <SalaryRangeSlider
          min={0}
          max={50}
          value={[urlMinSalary, urlMaxSalary]}
          onChange={(value) => updateFilters({ minSalary: value[0], maxSalary: value[1] })}
        />
      </div>
      
      {/* Date Posted */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
        <label className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
          <Clock className="h-4 w-4 text-cyan-600" />
          Date Posted
        </label>
        <div className="space-y-2.5">
          {dateFilters.map((filter) => (
            <label key={filter.value} className="flex items-center gap-2.5 cursor-pointer group">
              <input
                type="radio"
                name="datePosted"
                checked={urlDateFilter === filter.value}
                onChange={() => updateFilters({ datePosted: urlDateFilter === filter.value ? '' : filter.value })}
                className="h-4 w-4 border-slate-300 text-cyan-600 focus:ring-cyan-500 transition-all"
              />
              <span className="text-sm font-medium text-slate-700 group-hover:text-cyan-700 transition-colors">{filter.label}</span>
            </label>
          ))}
        </div>
      </div>
      
      {/* Special Filters - Checkboxes */}
      <div className="space-y-3">
        {/* Featured Only */}
        <div className="rounded-xl border-2 border-yellow-200 bg-gradient-to-r from-yellow-50 to-amber-50 p-3">
          <label className="flex items-center gap-3 cursor-pointer group">
            <input
              type="checkbox"
              checked={urlFeaturedOnly}
              onChange={(e) => updateFilters({ featuredOnly: e.target.checked })}
              className="h-5 w-5 rounded-lg border-yellow-300 text-yellow-600 focus:ring-yellow-500 transition-all"
            />
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-yellow-600" />
              <span className="text-sm font-bold text-slate-900 group-hover:text-yellow-800 transition-colors">
                Featured Jobs Only
              </span>
            </div>
          </label>
        </div>
        
        {/* Freshers Only */}
        <div className="rounded-xl border-2 border-cyan-200 bg-gradient-to-r from-cyan-50 to-sky-50 p-3">
          <label className="flex items-center gap-3 cursor-pointer group">
            <input
              type="checkbox"
              checked={urlFreshersOnly}
              onChange={(e) => updateFilters({ freshersOnly: e.target.checked })}
              className="h-5 w-5 rounded-lg border-cyan-300 text-cyan-600 focus:ring-cyan-500 transition-all"
            />
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-cyan-600" />
              <span className="text-sm font-bold text-slate-900 group-hover:text-cyan-800 transition-colors">
                Freshers Only
              </span>
            </div>
          </label>
        </div>
        
        {/* Verified Companies */}
        <div className="rounded-xl border-2 border-green-200 bg-gradient-to-r from-green-50 to-emerald-50 p-3">
          <label className="flex items-center gap-3 cursor-pointer group">
            <input
              type="checkbox"
              checked={urlVerifiedOnly}
              onChange={(e) => updateFilters({ verifiedOnly: e.target.checked })}
              className="h-5 w-5 rounded-lg border-green-300 text-green-600 focus:ring-green-500 transition-all"
            />
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-green-600" />
              <span className="text-sm font-bold text-slate-900 group-hover:text-green-800 transition-colors">
                Verified Companies
              </span>
            </div>
          </label>
        </div>
        
        {/* With Salary Info */}
        <div className="rounded-xl border-2 border-teal-200 bg-gradient-to-r from-teal-50 to-cyan-50 p-3">
          <label className="flex items-center gap-3 cursor-pointer group">
            <input
              type="checkbox"
              checked={urlWithSalary}
              onChange={(e) => updateFilters({ withSalary: e.target.checked })}
              className="h-5 w-5 rounded-lg border-teal-300 text-teal-600 focus:ring-teal-500 transition-all"
            />
            <div className="flex items-center gap-2">
              <IndianRupee className="h-4 w-4 text-teal-600" />
              <span className="text-sm font-bold text-slate-900 group-hover:text-teal-800 transition-colors">
                With Salary Info
              </span>
            </div>
          </label>
        </div>
        
        {/* Active Deadline */}
        <div className="rounded-xl border-2 border-red-200 bg-gradient-to-r from-red-50 to-rose-50 p-3">
          <label className="flex items-center gap-3 cursor-pointer group">
            <input
              type="checkbox"
              checked={urlActiveDeadline}
              onChange={(e) => updateFilters({ activeDeadline: e.target.checked })}
              className="h-5 w-5 rounded-lg border-red-300 text-red-600 focus:ring-red-500 transition-all"
            />
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-red-600" />
              <span className="text-sm font-bold text-slate-900 group-hover:text-red-800 transition-colors">
                Active Deadline
              </span>
            </div>
          </label>
        </div>
      </div>
    </div>
  );
}

export function JobDetailsPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState<JobAdvertisement | null>(null);
  const [company, setCompany] = useState<Pick<
    Company,
    'id' | 'name' | 'slug' | 'logo' | 'website' | 'isVerified'
    | 'industry' | 'description' | 'headquarters' | 'size' | 'foundedYear'
  > | null>(null);
  const [companyJobs, setCompanyJobs] = useState<JobAdvertisement[]>([]);
  const [isJobLoading, setIsJobLoading] = useState(true);
  const [jobLoadError, setJobLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    setIsJobLoading(true);
    setJobLoadError(false);
    setJob(null);
    setCompany(null);
    setCompanyJobs([]);

    if (!slug) {
      setIsJobLoading(false);
      return () => {
        active = false;
      };
    }

    apiClient.get<{
      item: JobAdvertisement;
      company: Pick<
        Company,
        'id' | 'name' | 'slug' | 'logo' | 'website' | 'isVerified'
        | 'industry' | 'description' | 'headquarters' | 'size' | 'foundedYear'
      >;
      relatedJobs: JobAdvertisement[];
    }>(`/jobs/${encodeURIComponent(slug)}`)
      .then(({ data }) => {
        if (!active) return;
        setJob(data.item);
        setCompany(data.company);
        setCompanyJobs(data.relatedJobs);
        apiClient.post('/events/views', {
          entityType: 'job',
          entityId: data.item.id,
        }).catch((error: unknown) => {
          console.error('Unable to record the job view.', error);
        });
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (!isAxiosError(error) || error.response?.status !== 404) {
          console.error('Unable to load public job details.', error);
          setJobLoadError(true);
        }
      })
      .finally(() => {
        if (active) setIsJobLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);
  
  // Set page title for SEO
  useEffect(() => {
    if (job) {
      document.title = `${job.title} at ${job.companyName} | Digital Ads`;
      updateMetaTags({
        title: `${job.title} at ${job.companyName}`,
        description: job.description,
        image: job.companyLogo,
        url: window.location.href,
        type: 'article',
      });
    } else {
      document.title = 'Job Not Found | Digital Ads';
    }
    return () => {
      document.title = 'Digital Ads — Job Discovery Portal';
      cleanupMetaTags();
    };
  }, [job]);
  
  // Other jobs by same company (excluding current)
  // Check job expiration
  const isExpired = useMemo(() => {
    if (!job) return false;
    if (job.status === 'expired') return true;
    const deadline = new Date(job.applicationDeadline);
    return deadline < new Date();
  }, [job]);

  if (isJobLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p role="status" className="text-sm text-slate-600">Loading job details...</p>
      </div>
    );
  }

  if (jobLoadError) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Unable to load this job</h1>
        <p role="alert" className="mt-3 text-sm text-slate-600">Please check your connection and try again.</p>
        <Link to={ROUTES.JOBS} className="mt-6 text-sm font-medium text-indigo-600 hover:text-indigo-700">
          Browse All Jobs
        </Link>
      </div>
    );
  }

  // Job not found
  if (!job || !company) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-white px-4 text-center">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-slate-100 to-slate-200">
          <Briefcase className="h-9 w-9 text-slate-400" />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Job Not Found</h1>
        <p className="mt-3 max-w-md text-sm text-slate-600">
          This job advertisement doesn't exist or has been removed. It may have been filled or the posting period has ended.
        </p>
        <Link
          to={ROUTES.JOBS}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 transition-all hover:from-indigo-700 hover:to-purple-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Browse All Jobs
        </Link>
      </div>
    );
  }

  // Unpublished job — treat same as not found (don't expose)
  if (job.status === 'draft' || job.status === 'archived') {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-white px-4 text-center">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-slate-100 to-slate-200">
          <Briefcase className="h-9 w-9 text-slate-400" />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Job Not Available</h1>
        <p className="mt-3 max-w-md text-sm text-slate-600">
          This job advertisement is currently unavailable.
        </p>
        <Link
          to={ROUTES.JOBS}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 transition-all hover:from-indigo-700 hover:to-purple-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Browse All Jobs
        </Link>
      </div>
    );
  }

  const jobUrl = window.location.href;

  // Build structured data for active jobs only
  const structuredData = !isExpired ? {
    '@context': 'https://schema.org/',
    '@type': 'JobPosting',
    title: job.title,
    description: job.description,
    datePosted: job.postedDate,
    validThrough: job.applicationDeadline,
    employmentType: job.employmentType.toUpperCase().replace('-', '_'),
    hiringOrganization: {
      '@type': 'Organization',
      name: job.companyName,
      logo: job.companyLogo,
      url: company?.website,
    },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: job.location,
        addressCountry: 'IN',
      },
    },
    ...(job.salaryRange && {
      baseSalary: {
        '@type': 'MonetaryAmount',
        currency: 'INR',
        value: { '@type': 'QuantitativeValue', value: job.salaryRange },
      },
    }),
  } : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30">
      {/* SEO structured data */}
      {structuredData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      )}

      {/* Gradient page header band */}
      <div className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 py-10">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCI+PHBhdGggZD0iTTM2IDM0YzAtMiAyLTQgNC00czQgMSA0IDMtMiA0LTQgNC00LTItNC00eiIvPjwvZz48L2c+PC9zdmc+')] opacity-40" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <nav className="mb-5 flex items-center gap-2 text-sm text-indigo-200">
            <Link to={ROUTES.HOME} className="hover:text-white transition-colors">Home</Link>
            <span>/</span>
            <Link to={ROUTES.JOBS} className="hover:text-white transition-colors">Jobs</Link>
            <span>/</span>
            <span className="text-white font-medium truncate max-w-xs">{job.title}</span>
          </nav>

          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-5">
              {/* Company logo */}
              <div className="relative shrink-0">
                <div className="absolute -inset-1 rounded-2xl bg-white/20 blur-sm" />
                <img
                  src={job.companyLogo}
                  alt={job.companyName}
                  className="relative h-16 w-16 rounded-2xl border-2 border-white/30 bg-white shadow-lg"
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  {job.isFeatured && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-yellow-400/20 border border-yellow-300/50 px-2.5 py-0.5 text-xs font-bold text-yellow-200">
                      <Star className="h-3 w-3 fill-current" /> Featured
                    </span>
                  )}
                  {company?.isVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-400/20 border border-green-300/50 px-2.5 py-0.5 text-xs font-bold text-green-200">
                      <CheckCircle className="h-3 w-3" /> Verified Company
                    </span>
                  )}
                  {isExpired && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-400/20 border border-red-300/50 px-2.5 py-0.5 text-xs font-bold text-red-200">
                      <AlertTriangle className="h-3 w-3" /> Expired
                    </span>
                  )}
                </div>
                <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                  {job.title}
                </h1>
                <p className="mt-1 font-medium text-indigo-200">{job.companyName}</p>
              </div>
            </div>

            {/* Header action buttons (desktop) */}
            <div className="hidden sm:flex items-center gap-3">
              <ShareJobButton jobTitle={job.title} jobUrl={jobUrl} />
              <SaveJobButton jobId={job.id} jobTitle={job.title} />
            </div>
          </div>

          {/* Quick meta row */}
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-indigo-200">
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-indigo-300" />
              {job.location}
            </span>
            <span className="flex items-center gap-1.5">
              <Briefcase className="h-4 w-4 text-indigo-300" />
              {job.employmentType}
            </span>
            <span className="flex items-center gap-1.5">
              <Building2 className="h-4 w-4 text-indigo-300" />
              {job.workMode}
            </span>
            <span className="flex items-center gap-1.5">
              <Award className="h-4 w-4 text-indigo-300" />
              {job.experienceRange}
            </span>
            <span className="flex items-center gap-1.5">
              <IndianRupee className="h-4 w-4 text-indigo-300" />
              {job.salaryRange}
            </span>
            <span className="flex items-center gap-1.5">
              <Eye className="h-4 w-4 text-indigo-300" />
              {job.viewCount.toLocaleString()} views
            </span>
          </div>

          {/* Mobile action buttons */}
          <div className="mt-5 flex items-center gap-3 sm:hidden">
            <ShareJobButton jobTitle={job.title} jobUrl={jobUrl} />
            <SaveJobButton jobId={job.id} jobTitle={job.title} />
          </div>
        </div>
      </div>

      {/* Main content area */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Back button */}
        <button
          onClick={() => navigate(-1)}
          className="mb-8 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 shadow-sm hover:border-indigo-300 hover:text-indigo-600 transition-all"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Jobs
        </button>

        {/* Two-column layout */}
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          {/* ─── LEFT COLUMN ─── */}
          <div className="space-y-8 min-w-0">

            {/* Expired banner */}
            {isExpired && (
              <div className="flex items-start gap-4 rounded-2xl border border-red-200 bg-red-50 p-5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <h3 className="font-bold text-red-900">Application Period Closed</h3>
                  <p className="mt-1 text-sm text-red-700">
                    The application deadline for this position was{' '}
                    <strong>{job.applicationDeadline}</strong>. This role is no longer accepting
                    applications. Browse similar opportunities below.
                  </p>
                  <Link
                    to={`${ROUTES.JOBS}?categories=${encodeURIComponent(job.category)}`}
                    className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-red-700 hover:text-red-900 underline underline-offset-2"
                  >
                    Browse {job.category} jobs <ArrowLeft className="h-3.5 w-3.5 rotate-180" />
                  </Link>
                </div>
              </div>
            )}

            {/* About the Role */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 p-6 pb-5">
                <h2 className="font-display text-xl font-bold text-slate-900">About the Role</h2>
                <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500" />
              </div>
              <div className="p-6 pt-5">
                <p className="text-sm leading-7 text-slate-600">{job.description}</p>
              </div>
            </section>

            {/* Key Responsibilities */}
            {job.responsibilities.length > 0 && (
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-6 pb-5">
                  <h2 className="font-display text-xl font-bold text-slate-900">Key Responsibilities</h2>
                  <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-purple-500 to-pink-500" />
                </div>
                <ul className="divide-y divide-slate-50 p-6 pt-2 space-y-1">
                  {job.responsibilities.map((item, i) => (
                    <li key={i} className="flex items-start gap-3 py-3 text-sm text-slate-600">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-50 to-purple-50 border border-indigo-100 text-xs font-bold text-indigo-600">
                        {i + 1}
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Required Skills */}
            {job.requiredSkills.length > 0 && (
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-6 pb-5">
                  <h2 className="font-display text-xl font-bold text-slate-900">Required Skills</h2>
                  <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-pink-500 to-orange-500" />
                </div>
                <div className="p-6 pt-5">
                  <div className="flex flex-wrap gap-2.5">
                    {job.requiredSkills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-purple-50 px-3.5 py-1.5 text-sm font-semibold text-indigo-700 transition-all hover:border-indigo-400 hover:from-indigo-100"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* Qualifications */}
            {job.qualifications.length > 0 && (
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-6 pb-5">
                  <h2 className="font-display text-xl font-bold text-slate-900">Qualifications</h2>
                  <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-orange-500 to-amber-500" />
                </div>
                <ul className="p-6 pt-5 space-y-3">
                  {job.qualifications.map((q, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-slate-600">
                      <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
                      {q}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Additional Information */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 p-6 pb-5">
                <h2 className="font-display text-xl font-bold text-slate-900">Additional Information</h2>
                <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-cyan-500 to-blue-500" />
              </div>
              <div className="grid gap-4 p-6 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Job Category</p>
                  <p className="mt-1.5 font-semibold text-slate-900">{job.category}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Employment Type</p>
                  <p className="mt-1.5 font-semibold text-slate-900">{job.employmentType}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Work Mode</p>
                  <p className="mt-1.5 font-semibold text-slate-900">{job.workMode}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Work Location</p>
                  <p className="mt-1.5 font-semibold text-slate-900">{job.location}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Posted Date</p>
                  <p className="mt-1.5 font-semibold text-slate-900">{job.postedDate}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Application Deadline</p>
                  <p className={`mt-1.5 font-semibold ${isExpired ? 'text-red-600' : 'text-slate-900'}`}>
                    {job.applicationDeadline}
                    {isExpired && ' (Closed)'}
                  </p>
                </div>
              </div>
            </section>

            {/* Company Info Card */}
            {company && (
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="h-1 w-full bg-gradient-to-r from-emerald-400 via-teal-500 to-cyan-500" />
                <div className="border-b border-slate-100 p-6 pb-5">
                  <h2 className="font-display text-xl font-bold text-slate-900">About the Company</h2>
                  <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500" />
                </div>
                <div className="p-6 pt-5">
                  <div className="flex items-start gap-4">
                    <img
                      src={company.logo}
                      alt={company.name}
                      className="h-14 w-14 rounded-xl border border-slate-100 shadow-sm shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-lg font-bold text-slate-900">{company.name}</h3>
                        {company.isVerified && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-700">
                            <CheckCircle className="h-3 w-3" /> Verified
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-sm text-slate-500">{company.industry}</p>
                    </div>
                  </div>

                  <p className="mt-4 text-sm leading-7 text-slate-600">{company.description}</p>

                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <MapPin className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>{company.headquarters}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <Users className="h-4 w-4 text-teal-600 shrink-0" />
                      <span>{company.size}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <Calendar className="h-4 w-4 text-cyan-600 shrink-0" />
                      <span>Est. {company.foundedYear}</span>
                    </div>
                  </div>

                  {companyJobs.length > 0 && (
                    <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-100 px-4 py-3">
                      <p className="text-sm font-medium text-emerald-800">
                        <span className="font-bold text-emerald-900">{companyJobs.length}</span> more open{' '}
                        {companyJobs.length === 1 ? 'position' : 'positions'} at {company.name}
                      </p>
                    </div>
                  )}

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <Link
                      to={`/companies/${company.slug}`}
                      className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 transition-all hover:bg-emerald-100"
                    >
                      <Building2 className="h-4 w-4" />
                      View Company Profile
                    </Link>
                    {company.website && (
                      <a
                        href={company.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-all hover:border-slate-300 hover:bg-slate-50"
                      >
                        <Globe className="h-4 w-4" />
                        Company Website
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* Mobile Apply CTA */}
            <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-purple-50 p-5 lg:hidden">
              <h3 className="font-display text-lg font-bold text-slate-900">Ready to Apply?</h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Complete the free application form for {job.companyName}.
              </p>
              <div className="mt-4 flex gap-3">
                {isExpired ? (
                  <div className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-200 px-5 py-3.5 text-sm font-bold text-slate-500">
                    <AlertTriangle className="h-4 w-4" />
                    Application Closed
                  </div>
                ) : (
                  <GoogleFormApplyLink
                    jobSlug={job.slug}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 transition-all hover:from-indigo-700 hover:to-purple-700 active:scale-95"
                    appliedContent={(
                      <span className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-100 px-5 py-3.5 text-sm font-bold text-emerald-800">
                        Applied <CheckCircle className="h-4 w-4" />
                      </span>
                    )}
                  >
                    {(status) => (
                      <>
                        {status === 'Pending' ? 'Continue Application' : 'Apply Now'}
                        <ExternalLink className="h-4 w-4" />
                      </>
                    )}
                  </GoogleFormApplyLink>
                )}
              </div>
            </div>
          </div>

          {/* ─── RIGHT COLUMN (Sticky Sidebar) ─── */}
          <div className="hidden lg:block">
            <div className="sticky top-6 space-y-6">
              
              {/* Apply Now Card */}
              <div className="overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-lg">
                <div className="bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 p-5 text-white">
                  <h3 className="font-display text-lg font-bold">Apply for this Position</h3>
                  <p className="mt-1 text-sm text-indigo-100">
                    via {job.companyName}'s official website
                  </p>
                </div>
                <div className="p-5">
                  {isExpired ? (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center">
                      <AlertTriangle className="mx-auto mb-2 h-8 w-8 text-red-500" />
                      <p className="font-semibold text-red-900">Application Closed</p>
                      <p className="mt-1 text-xs text-red-700">
                        Deadline was {job.applicationDeadline}
                      </p>
                    </div>
                  ) : (
                    <GoogleFormApplyLink
                      jobSlug={job.slug}
                      className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4 text-base font-bold text-white shadow-lg shadow-indigo-500/30 transition-all hover:from-indigo-700 hover:to-purple-700 active:scale-[0.98]"
                      appliedContent={(
                        <span className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-emerald-100 px-6 py-4 text-base font-bold text-emerald-800">
                          Applied <CheckCircle className="h-5 w-5" />
                        </span>
                      )}
                    >
                      {(status) => (
                        <>
                          {status === 'Pending' ? 'Continue Application' : 'Apply Now'}
                          <ExternalLink className="h-5 w-5" />
                        </>
                      )}
                    </GoogleFormApplyLink>
                  )}

                  <div className="mt-4 flex gap-2.5">
                    <SaveJobButton jobId={job.id} jobTitle={job.title} className="flex-1 justify-center" />
                    <ShareJobButton jobTitle={job.title} jobUrl={jobUrl} className="flex-1 justify-center" />
                  </div>

                  <p className="mt-4 text-center text-xs text-slate-500">
                    Free application through Google Forms. The button changes after submission is confirmed.
                  </p>
                </div>
              </div>

              {/* Job Details Card */}
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-5 pb-4">
                  <h3 className="font-display text-base font-bold text-slate-900">Job Details</h3>
                </div>
                <div className="divide-y divide-slate-50 p-2">
                  {[
                    { icon: <IndianRupee className="h-4 w-4 text-green-600" />, label: 'Salary', value: job.salaryRange, color: 'text-green-700' },
                    { icon: <MapPin className="h-4 w-4 text-indigo-600" />, label: 'Location', value: job.location, color: 'text-indigo-700' },
                    { icon: <Award className="h-4 w-4 text-purple-600" />, label: 'Experience', value: job.experienceRange, color: 'text-purple-700' },
                    { icon: <Briefcase className="h-4 w-4 text-sky-600" />, label: 'Employment Type', value: job.employmentType, color: 'text-sky-700' },
                    { icon: <Building2 className="h-4 w-4 text-teal-600" />, label: 'Work Mode', value: job.workMode, color: 'text-teal-700' },
                    { icon: <Calendar className="h-4 w-4 text-pink-600" />, label: 'Deadline', value: job.applicationDeadline, color: isExpired ? 'text-red-600 font-bold' : 'text-pink-700' },
                    { icon: <Clock className="h-4 w-4 text-amber-600" />, label: 'Posted', value: job.postedDate, color: 'text-amber-700' },
                    { icon: <Eye className="h-4 w-4 text-slate-500" />, label: 'Views', value: job.viewCount.toLocaleString(), color: 'text-slate-700' },
                  ].map(({ icon, label, value, color }) => (
                    <div key={label} className="flex items-center gap-3 rounded-xl px-3 py-3">
                      <span className="shrink-0">{icon}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-slate-500">{label}</p>
                        <p className={`text-sm font-semibold ${color} truncate`}>{value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick links to category */}
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm p-5">
                <h3 className="mb-3 font-display text-sm font-bold text-slate-900">Browse Similar Roles</h3>
                <Link
                  to={`${ROUTES.JOBS}?categories=${encodeURIComponent(job.category)}`}
                  className="flex items-center justify-between rounded-xl bg-indigo-50 border border-indigo-100 px-4 py-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
                >
                  <span>{job.category}</span>
                  <ArrowLeft className="h-4 w-4 rotate-180" />
                </Link>
                <Link
                  to={`${ROUTES.JOBS}?locations=${encodeURIComponent(job.location)}`}
                  className="mt-2.5 flex items-center justify-between rounded-xl bg-emerald-50 border border-emerald-100 px-4 py-3 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors"
                >
                  <span>Jobs in {job.location}</span>
                  <ArrowLeft className="h-4 w-4 rotate-180" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Related Jobs */}
        <RelatedJobs currentJob={job} limit={4} />
      </div>

      {/* Mobile Sticky Bottom Apply Bar */}
      {!isExpired && (
        <div className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden shadow-2xl shadow-slate-900/10">
          <GoogleFormApplyLink
            jobSlug={job.slug}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4 text-base font-bold text-white shadow-lg shadow-indigo-500/25 transition-all active:scale-[0.98]"
            appliedContent={(
              <span className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-emerald-100 px-6 py-4 text-base font-bold text-emerald-800">
                Applied <CheckCircle className="h-5 w-5" />
              </span>
            )}
          >
            {(status) => (
              <>
                {status === 'Pending' ? 'Continue Application' : `Apply — ${job.companyName}`}
                <ExternalLink className="h-5 w-5" />
              </>
            )}
          </GoogleFormApplyLink>
        </div>
      )}
    </div>
  );
}

export function CompaniesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [isCompaniesLoading, setIsCompaniesLoading] = useState(true);
  const [companiesLoadError, setCompaniesLoadError] = useState(false);
  const [companiesReloadKey, setCompaniesReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsCompaniesLoading(true);
    setCompaniesLoadError(false);
    apiClient.get<{ items: Company[] }>('/companies')
      .then(({ data }) => {
        if (active) setCompanies(data.items);
      })
      .catch((error: unknown) => {
        console.error('Unable to load public companies.', error);
        if (active) {
          setCompanies([]);
          setCompaniesLoadError(true);
        }
      })
      .finally(() => {
        if (active) setIsCompaniesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [companiesReloadKey]);

  // Parse URL params
  const urlSearch = searchParams.get('q') || '';
  const urlIndustry = searchParams.get('industry') || '';
  const urlLocation = searchParams.get('location') || '';
  const urlSize = searchParams.get('size') || '';
  const urlHiringStatus = (searchParams.get('hiringStatus') || '') as CompanyHiringStatus;
  const urlSort = searchParams.get('sort') || 'name-asc';

  // Filter state
  const filters = { industry: urlIndustry, location: urlLocation, size: urlSize, hiringStatus: urlHiringStatus };

  const updateFilters = useCallback((newFilters: typeof filters) => {
    const params = new URLSearchParams(searchParams);
    Object.entries(newFilters).forEach(([key, val]) => {
      if (val) params.set(key, val);
      else params.delete(key);
    });
    setSearchParams(params);
  }, [searchParams, setSearchParams]);

  const clearAllFilters = useCallback(() => {
    setSearchParams({});
  }, [setSearchParams]);

  const handleSearch = (query: string) => {
    const params = new URLSearchParams(searchParams);
    if (query) params.set('q', query);
    else params.delete('q');
    setSearchParams(params);
  };

  // Filter companies
  const { allCompanies, filtered, featuredCompanies, totalHiring, totalOpenJobs } = useMemo(() => {
    let results = [...companies];

    // Search
    if (urlSearch) {
      const q = urlSearch.toLowerCase();
      results = results.filter(
        c =>
          c.name.toLowerCase().includes(q) ||
          c.industry.toLowerCase().includes(q) ||
          c.headquarters.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q)
      );
    }

    // Filters
    if (urlIndustry) results = results.filter(c => c.industry === urlIndustry);
    if (urlLocation) results = results.filter(c => c.headquarters.includes(urlLocation));
    if (urlSize) {
      results = results.filter(c => {
        // Match size brackets
        const size = c.size.toLowerCase();
        const filter = urlSize.toLowerCase();
        return size.includes(filter.split('–')[0].trim()) || size === filter;
      });
    }
    if (urlHiringStatus === 'hiring') results = results.filter(c => c.activeJobsCount > 0);
    if (urlHiringStatus === 'not-hiring') results = results.filter(c => c.activeJobsCount === 0);

    // Sort
    if (urlSort === 'name-asc') results.sort((a, b) => a.name.localeCompare(b.name));
    else if (urlSort === 'name-desc') results.sort((a, b) => b.name.localeCompare(a.name));
    else if (urlSort === 'jobs-desc') results.sort((a, b) => b.activeJobsCount - a.activeJobsCount);
    else if (urlSort === 'recent') results.sort((a, b) => b.foundedYear - a.foundedYear);

    const featured = companies.filter(c => c.isVerified && c.activeJobsCount > 0).slice(0, 3);
    const hiring = companies.filter(c => c.activeJobsCount > 0).length;
    const jobs = companies.reduce((sum, c) => sum + c.activeJobsCount, 0);

    return {
      allCompanies: companies,
      filtered: results,
      featuredCompanies: featured,
      totalHiring: hiring,
      totalOpenJobs: jobs,
    };
  }, [companies, urlSearch, urlIndustry, urlLocation, urlSize, urlHiringStatus, urlSort]);

  const activeFilterCount = [urlSearch, urlIndustry, urlLocation, urlSize, urlHiringStatus].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50/30">
      {/* Page Header */}
      <div className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-600 py-16">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4xIj48cGF0aCBkPSJNMzYgMzRjMC0yIDItNCA0LTRzNCAxIDQgMy0yIDQtNCA0LTQtMi00LTR6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-30" />
        
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-md px-4 py-1.5 mb-4">
            <Building2 className="h-4 w-4 text-white" />
            <span className="text-sm font-medium text-white">Company Directory</span>
          </div>
          <h1 className="font-display text-4xl font-bold text-white sm:text-5xl">
            Discover Companies That Are Hiring
          </h1>
          <p className="mt-3 text-lg text-emerald-100 max-w-3xl">
            Explore companies, understand their work culture and discover career opportunities directly from their hiring advertisements.
          </p>

          {/* Stats */}
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <div className="rounded-xl bg-white/10 backdrop-blur-md px-5 py-3 border border-white/20">
              <div className="text-2xl font-bold text-white">{allCompanies.length}</div>
              <div className="text-sm text-emerald-200">Total Companies</div>
            </div>
            <div className="rounded-xl bg-white/10 backdrop-blur-md px-5 py-3 border border-white/20">
              <div className="text-2xl font-bold text-white">{totalHiring}</div>
              <div className="text-sm text-emerald-200">Currently Hiring</div>
            </div>
            <div className="rounded-xl bg-white/10 backdrop-blur-md px-5 py-3 border border-white/20">
              <div className="text-2xl font-bold text-white">{totalOpenJobs}</div>
              <div className="text-sm text-emerald-200">Active Job Openings</div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Search bar */}
        <div className="mb-8">
          <CompanySearchBar value={urlSearch} onChange={(v) => handleSearch(v)} onSearch={handleSearch} />
        </div>

        {/* Featured Companies */}
        {featuredCompanies.length > 0 && !urlSearch && activeFilterCount === 0 && (
          <div className="mb-12">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-900">Featured Companies</h2>
                <p className="mt-1 text-sm text-slate-600">Top verified companies actively hiring</p>
              </div>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredCompanies.map(c => (
                <CompanyCard key={c.id} company={c} featured />
              ))}
            </div>
          </div>
        )}

        <div className="lg:grid lg:grid-cols-[300px_1fr] lg:gap-8">
          {/* Desktop Filter Sidebar */}
          <aside className="hidden lg:block">
            <div className="sticky top-6">
              <CompanyFilterSidebar
                filters={filters}
                onChange={updateFilters}
                onClear={clearAllFilters}
                activeFilterCount={activeFilterCount}
              />
            </div>
          </aside>

          {/* Main Content */}
          <main>
            {/* Mobile filter + sort bar */}
            <div className="mb-5 flex items-center justify-between gap-4 lg:hidden">
              <button
                onClick={() => setIsFilterDrawerOpen(true)}
                className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 active:scale-95"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters
                {activeFilterCount > 0 && (
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              <select
                value={urlSort}
                onChange={e => {
                  const params = new URLSearchParams(searchParams);
                  params.set('sort', e.target.value);
                  setSearchParams(params);
                }}
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 shadow-sm"
              >
                <option value="name-asc">Name: A-Z</option>
                <option value="name-desc">Name: Z-A</option>
                <option value="jobs-desc">Most Job Openings</option>
                <option value="recent">Recently Added</option>
              </select>
            </div>

            {/* Desktop sort bar */}
            <div className="mb-6 hidden items-center justify-between lg:flex">
              <p className="text-sm text-slate-600">
                <span className="font-bold text-slate-900">{filtered.length}</span>{' '}
                {filtered.length === 1 ? 'company' : 'companies'} found
              </p>

              <div className="flex items-center gap-2">
                <SortAsc className="h-4 w-4 text-slate-500" />
                <select
                  value={urlSort}
                  onChange={e => {
                    const params = new URLSearchParams(searchParams);
                    params.set('sort', e.target.value);
                    setSearchParams(params);
                  }}
                  className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 shadow-sm"
                >
                  <option value="name-asc">Name: A-Z</option>
                  <option value="name-desc">Name: Z-A</option>
                  <option value="jobs-desc">Most Job Openings</option>
                  <option value="recent">Recently Added</option>
                </select>
              </div>
            </div>

            {/* Company Grid */}
            {isCompaniesLoading ? (
              <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">Loading companies...</p>
            ) : companiesLoadError ? (
              <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center text-sm text-rose-700">
                <p>Unable to load companies. Check your connection and try again.</p>
                <button
                  type="button"
                  onClick={() => setCompaniesReloadKey((key) => key + 1)}
                  className="mt-4 rounded-lg bg-white px-4 py-2 font-semibold text-rose-700 shadow-sm"
                >
                  Retry
                </button>
              </div>
            ) : filtered.length === 0 ? (
              <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-12 text-center shadow-sm">
                <div className="absolute top-0 right-0 h-32 w-32 rounded-full bg-emerald-100 opacity-50 blur-3xl" />
                <div className="absolute bottom-0 left-0 h-32 w-32 rounded-full bg-teal-100 opacity-50 blur-3xl" />
                
                <div className="relative">
                  <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-emerald-100 to-teal-100">
                    <Building2 className="h-10 w-10 text-emerald-600" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">No companies found</h3>
                  <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
                    We couldn't find any companies matching your criteria. Try adjusting your filters or search terms.
                  </p>
                  {activeFilterCount > 0 && (
                    <Button variant="accent" size="lg" className="mt-6" onClick={clearAllFilters}>
                      <Filter className="h-4 w-4" />
                      Clear All Filters
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                {filtered.map(company => (
                  <CompanyCard key={company.id} company={company} />
                ))}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {isFilterDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsFilterDrawerOpen(false)} />
          <div className="absolute bottom-0 left-0 right-0 max-h-[90vh] overflow-y-auto rounded-t-3xl bg-white shadow-2xl">
            <div className="flex justify-center pt-3 pb-1">
              <div className="h-1 w-10 rounded-full bg-slate-300" />
            </div>
            
            <div className="sticky top-0 z-10 flex items-center justify-between bg-white px-5 pb-4 pt-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600">
                  <SlidersHorizontal className="h-4 w-4 text-white" />
                </div>
                <h2 className="text-lg font-bold text-slate-900">Filter Companies</h2>
                {activeFilterCount > 0 && (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700">
                    {activeFilterCount}
                  </span>
                )}
              </div>
              <button
                onClick={() => setIsFilterDrawerOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            
            <div className="p-5">
              <CompanyFilterSidebar
                filters={filters}
                onChange={updateFilters}
                onClear={clearAllFilters}
                activeFilterCount={activeFilterCount}
              />
            </div>
            
            <div className="sticky bottom-0 border-t border-slate-100 bg-white p-5">
              <div className="flex gap-3">
                {activeFilterCount > 0 && (
                  <button
                    onClick={() => { clearAllFilters(); setIsFilterDrawerOpen(false); }}
                    className="flex-1 rounded-xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Clear All
                  </button>
                )}
                <button
                  onClick={() => setIsFilterDrawerOpen(false)}
                  className="flex-[2] rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 py-3 text-sm font-bold text-white shadow-lg hover:from-emerald-700 hover:to-teal-700"
                >
                  Show {filtered.length} {filtered.length === 1 ? 'Company' : 'Companies'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function CompanyDetailsPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [company, setCompany] = useState<Company | null>(null);
  const [companyJobs, setCompanyJobs] = useState<JobAdvertisement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [companyNotFound, setCompanyNotFound] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setCompany(null);
    setCompanyJobs([]);
    setCompanyNotFound(false);
    setLoadError(false);

    apiClient.get<{ item: Company; jobs: JobAdvertisement[] }>(
      `/companies/${encodeURIComponent(slug ?? '')}`,
    )
      .then(({ data }) => {
        if (!active) return;
        setCompany(data.item);
        setCompanyJobs(data.jobs);
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (isAxiosError(error) && error.response?.status === 404) {
          setCompanyNotFound(true);
        } else {
          console.error('Unable to load public company profile.', error);
          setLoadError(true);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, reloadKey]);

  // Set page title for SEO
  useEffect(() => {
    if (isLoading) return;
    if (company) {
      document.title = `${company.name} — Company Profile | Digital Ads`;
      updateMetaTags({
        title: `${company.name} — ${company.industry}`,
        description: company.description,
        image: company.logo,
        url: window.location.href,
        type: 'article',
      });
    } else {
      document.title = 'Company Not Found | Digital Ads';
    }
    return () => {
      document.title = 'Digital Ads — Job Discovery Portal';
      cleanupMetaTags();
    };
  }, [company, companyNotFound, isLoading]);

  if (isLoading) {
    return <div className="flex min-h-[60vh] items-center justify-center text-sm text-slate-600">Loading company profile...</div>;
  }

  if (loadError) {
    return (
      <div role="alert" className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Unable to Load Company</h1>
        <p className="mt-3 text-sm text-slate-600">The company profile could not be loaded. Check your connection and try again.</p>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          className="mt-6 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-white px-4 text-center">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-slate-100 to-slate-200">
          <Building2 className="h-9 w-9 text-slate-400" />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Company Not Found</h1>
        <p className="mt-3 max-w-md text-sm text-slate-600">
          This company profile doesn't exist or has been removed.
        </p>
        <Link
          to={ROUTES.COMPANIES}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-3 text-sm font-bold text-white shadow-lg hover:from-emerald-700 hover:to-teal-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Browse All Companies
        </Link>
      </div>
    );
  }

  const isHiring = companyJobs.length > 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50/30">
      {/* Company Header Band */}
      <div className="relative overflow-hidden bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-600 py-12">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCI+PHBhdGggZD0iTTM2IDM0YzAtMiAyLTQgNC00czQgMSA0IDMtMiA0LTQgNC00LTItNC00eiIvPjwvZz48L2c+PC9zdmc+')] opacity-40" />
        
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <nav className="mb-5 flex items-center gap-2 text-sm text-emerald-200">
            <Link to={ROUTES.HOME} className="hover:text-white transition-colors">Home</Link>
            <span>/</span>
            <Link to={ROUTES.COMPANIES} className="hover:text-white transition-colors">Companies</Link>
            <span>/</span>
            <span className="text-white font-medium truncate max-w-xs">{company.name}</span>
          </nav>

          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-center gap-5">
              <div className="relative shrink-0">
                <div className="absolute -inset-1 rounded-2xl bg-white/20 blur-sm" />
                <img
                  src={company.logo}
                  alt={company.name}
                  className="relative h-20 w-20 rounded-2xl border-2 border-white/30 bg-white shadow-lg"
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  {company.isVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-400/20 border border-green-300/50 px-2.5 py-0.5 text-xs font-bold text-green-200">
                      <CheckCircle className="h-3 w-3" /> Verified Company
                    </span>
                  )}
                  {isHiring && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 border border-emerald-300/50 px-2.5 py-0.5 text-xs font-bold text-emerald-200">
                      <Briefcase className="h-3 w-3" /> Hiring Now
                    </span>
                  )}
                </div>
                <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
                  {company.name}
                </h1>
                <p className="mt-1 font-medium text-emerald-200">{company.industry}</p>
              </div>
            </div>

            {/* Header action (desktop) */}
            {company.website && (
              <a
                href={company.website}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:flex items-center gap-2 rounded-xl border-2 border-white/30 bg-white/10 backdrop-blur-md px-5 py-3 text-sm font-bold text-white hover:bg-white/20 transition-all"
              >
                <Globe className="h-4 w-4" />
                Visit Website
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          {/* Quick meta row */}
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-emerald-200">
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-emerald-300" />
              {company.headquarters}
            </span>
            <span className="flex items-center gap-1.5">
              <Users className="h-4 w-4 text-emerald-300" />
              {company.size}
            </span>
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-emerald-300" />
              Founded {company.foundedYear}
            </span>
            <span className="flex items-center gap-1.5">
              <Briefcase className="h-4 w-4 text-emerald-300" />
              {companyJobs.length} Open {companyJobs.length === 1 ? 'Position' : 'Positions'}
            </span>
          </div>

          {/* Mobile action */}
          {company.website && (
            <div className="mt-5 sm:hidden">
              <a
                href={company.website}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-xl border-2 border-white/30 bg-white/10 backdrop-blur-md px-5 py-3 text-sm font-bold text-white hover:bg-white/20"
              >
                <Globe className="h-4 w-4" />
                Visit Website
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Main content */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Back button */}
        <button
          onClick={() => navigate(-1)}
          className="mb-8 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 shadow-sm hover:border-emerald-300 hover:text-emerald-600 transition-all"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Companies
        </button>

        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          {/* Left column */}
          <div className="space-y-8">
            {/* About Company */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 p-6 pb-5">
                <h2 className="font-display text-xl font-bold text-slate-900">About {company.name}</h2>
                <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500" />
              </div>
              <div className="p-6 pt-5">
                <p className="text-sm leading-7 text-slate-600">{company.description}</p>
              </div>
            </section>

            {/* Open Positions */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 p-6 pb-5">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Open Positions ({companyJobs.length})
                </h2>
                <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500" />
              </div>

              {companyJobs.length === 0 ? (
                <div className="p-8 text-center">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
                    <Briefcase className="h-8 w-8 text-slate-400" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">No Open Positions</h3>
                  <p className="mt-2 text-sm text-slate-600">
                    {company.name} is not currently hiring. Check back later or explore other companies.
                  </p>
                  <Link
                    to={ROUTES.COMPANIES}
                    className="mt-4 inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    Browse Other Companies
                  </Link>
                </div>
              ) : (
                <div className="grid gap-6 p-6 sm:grid-cols-2">
                  {companyJobs.map(job => (
                    <JobCard key={job.id} job={job} />
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right sidebar */}
          <div className="space-y-6">
            {/* Company Info Card */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 p-5 pb-4">
                <h3 className="font-display text-base font-bold text-slate-900">Company Information</h3>
              </div>
              <div className="divide-y divide-slate-50 p-2">
                {[
                  { icon: <Building2 className="h-4 w-4 text-indigo-600" />, label: 'Industry', value: company.industry },
                  { icon: <MapPin className="h-4 w-4 text-emerald-600" />, label: 'Headquarters', value: company.headquarters },
                  { icon: <Users className="h-4 w-4 text-sky-600" />, label: 'Company Size', value: company.size },
                  { icon: <Calendar className="h-4 w-4 text-purple-600" />, label: 'Founded', value: company.foundedYear.toString() },
                  { icon: <Briefcase className="h-4 w-4 text-teal-600" />, label: 'Open Roles', value: companyJobs.length.toString() },
                ].map(({ icon, label, value }) => (
                  <div key={label} className="flex items-center gap-3 rounded-xl px-3 py-3">
                    <span className="shrink-0">{icon}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-slate-500">{label}</p>
                      <p className="text-sm font-semibold text-slate-900 truncate">{value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick actions */}
            {company.website && (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm p-5">
                <h3 className="mb-3 font-display text-sm font-bold text-slate-900">External Links</h3>
                <a
                  href={company.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-xl bg-emerald-50 border border-emerald-100 px-4 py-3 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Globe className="h-4 w-4" />
                    Official Website
                  </span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function InternshipsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [publishedInternships, setPublishedInternships] = useState<Internship[]>([]);
  const [isInternshipsLoading, setIsInternshipsLoading] = useState(true);
  const [internshipsLoadError, setInternshipsLoadError] = useState(false);
  const [internshipsReloadKey, setInternshipsReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsInternshipsLoading(true);
    setInternshipsLoadError(false);
    apiClient.get<{ items: Internship[] }>('/internships')
      .then(({ data }) => {
        if (active) setPublishedInternships(data.items);
      })
      .catch((error: unknown) => {
        console.error('Unable to load public internships.', error);
        if (active) {
          setPublishedInternships([]);
          setInternshipsLoadError(true);
        }
      })
      .finally(() => {
        if (active) setIsInternshipsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [internshipsReloadKey]);
  
  // Parse URL params
  const urlSearch = searchParams.get('q') || '';
  const urlLocations = searchParams.get('locations')?.split(',').filter(Boolean) || [];
  const urlCategories = searchParams.get('categories')?.split(',').filter(Boolean) || [];
  const urlWorkModes = searchParams.get('workModes')?.split(',').filter(Boolean) || [];
  const urlDurations = searchParams.get('durations')?.split(',').filter(Boolean) || [];
  const urlWithStipend = searchParams.get('withStipend') === 'true';
  const urlSort = searchParams.get('sort') || 'latest';
  
  const updateFilters = useCallback((updates: Record<string, string | string[] | boolean>) => {
    const newParams = new URLSearchParams(searchParams);
    
    Object.entries(updates).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        if (value.length > 0) {
          newParams.set(key, value.join(','));
        } else {
          newParams.delete(key);
        }
      } else if (value === '' || value === false) {
        newParams.delete(key);
      } else {
        newParams.set(key, String(value));
      }
    });
    
    setSearchParams(newParams);
  }, [searchParams, setSearchParams]);
  
  // Filter logic
  const filteredInternships = useMemo(() => {
    let results = publishedInternships.filter(i => i.status === 'published');
    
    // Search filter
    if (urlSearch.trim()) {
      const query = urlSearch.toLowerCase();
      results = results.filter(
        i =>
          i.title.toLowerCase().includes(query) ||
          i.companyName.toLowerCase().includes(query) ||
          i.location.toLowerCase().includes(query) ||
          i.requiredSkills.some(skill => skill.toLowerCase().includes(query))
      );
    }
    
    // Location filter
    if (urlLocations.length > 0) {
      results = results.filter(i => urlLocations.includes(i.location));
    }
    
    // Category filter
    if (urlCategories.length > 0) {
      results = results.filter(i => urlCategories.includes(i.category));
    }
    
    // Work mode filter
    if (urlWorkModes.length > 0) {
      results = results.filter(i => urlWorkModes.includes(i.workMode));
    }
    
    // Duration filter (simple bracket matching)
    if (urlDurations.length > 0) {
      results = results.filter(i => {
        const durationMatch = i.duration.match(/\d+/);
        if (!durationMatch) return false;
        const months = parseInt(durationMatch[0], 10);
        return urlDurations.some(bracket => {
          if (bracket === '1-3') return months >= 1 && months <= 3;
          if (bracket === '4-6') return months >= 4 && months <= 6;
          if (bracket === '6+') return months > 6;
          return false;
        });
      });
    }
    
    // With stipend filter
    if (urlWithStipend) {
      results = results.filter(i => !i.stipend.toLowerCase().includes('unpaid'));
    }
    
    // Filter out expired internships
    results = results.filter(i => new Date(i.applicationDeadline) >= new Date());
    
    return results;
  }, [publishedInternships, urlSearch, urlLocations, urlCategories, urlWorkModes, urlDurations, urlWithStipend]);
  
  // Sort logic
  const sortedInternships = useMemo(() => {
    const copy = [...filteredInternships];
    
    if (urlSort === 'latest') {
      copy.sort((a, b) => new Date(b.postedDate).getTime() - new Date(a.postedDate).getTime());
    } else if (urlSort === 'deadline') {
      copy.sort((a, b) => new Date(a.applicationDeadline).getTime() - new Date(b.applicationDeadline).getTime());
    } else if (urlSort === 'stipend') {
      copy.sort((a, b) => {
        const getStipendValue = (s: string) => {
          const match = s.match(/[\d,]+/);
          return match ? parseInt(match[0].replace(/,/g, ''), 10) : 0;
        };
        return getStipendValue(b.stipend) - getStipendValue(a.stipend);
      });
    }
    
    return copy;
  }, [filteredInternships, urlSort]);
  
  // Extract unique filter values
  const allLocations = useMemo(() => [...new Set(publishedInternships.map(i => i.location))].sort(), [publishedInternships]);
  const allCategories = useMemo(() => [...new Set(publishedInternships.map(i => i.category))].sort(), [publishedInternships]);
  const allWorkModes = useMemo(() => [...new Set(publishedInternships.map(i => i.workMode))].sort(), [publishedInternships]);
  
  const locationOptions = useMemo(() => allLocations.map(loc => ({ value: loc, label: loc })), [allLocations]);
  const categoryOptions = useMemo(() => allCategories.map(cat => ({ value: cat, label: cat })), [allCategories]);
  const workModeOptions = useMemo(() => allWorkModes.map(mode => ({ value: mode, label: mode })), [allWorkModes]);
  const durationOptions = [
    { value: '1-3', label: '1-3 months' },
    { value: '4-6', label: '4-6 months' },
    { value: '6+', label: '6+ months' },
  ];
  
  const clearAllFilters = () => {
    setSearchParams(new URLSearchParams());
  };
  
  const hasActiveFilters = urlSearch || urlLocations.length > 0 || urlCategories.length > 0 || 
    urlWorkModes.length > 0 || urlDurations.length > 0 || urlWithStipend;
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-purple-50/30">
      {/* Hero Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 py-12">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCI+PHBhdGggZD0iTTM2IDM0YzAtMiAyLTQgNC00czQgMSA0IDMtMiA0LTQgNC00LTItNC00eiIvPjwvZz48L2c+PC9zdmc+')] opacity-40" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav className="mb-4 flex items-center gap-2 text-sm text-indigo-200">
            <Link to={ROUTES.HOME} className="hover:text-white transition-colors">Home</Link>
            <span>/</span>
            <span className="text-white font-medium">Internships</span>
          </nav>
          
          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            Internship Opportunities
          </h1>
          <p className="mt-2 text-base text-indigo-100 max-w-2xl">
            {sortedInternships.length} paid internships with official application links. Build your career with leading companies.
          </p>
        </div>
      </div>
      
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Search and Sort Bar */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1 max-w-xl">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search internships, companies, skills, or locations..."
                value={urlSearch}
                onChange={e => updateFilters({ q: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-12 pr-4 text-sm shadow-sm transition-all focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <select
              value={urlSort}
              onChange={e => updateFilters({ sort: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-300 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            >
              <option value="latest">Latest First</option>
              <option value="deadline">Deadline Soon</option>
              <option value="stipend">Stipend: High to Low</option>
            </select>
            
            <button
              onClick={() => setIsFilterDrawerOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition-all hover:bg-indigo-100 lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
              {hasActiveFilters && <span className="rounded-full bg-indigo-600 px-1.5 py-0.5 text-xs text-white">•</span>}
            </button>
          </div>
        </div>
        
        {/* Two-column layout: Filters (left) + Results (right) */}
        <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
          {/* Desktop Sidebar Filters */}
          <aside className="hidden lg:block space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-slate-900">Filters</h2>
                {hasActiveFilters && (
                  <button
                    onClick={clearAllFilters}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    Clear All
                  </button>
                )}
              </div>
              
              <div className="space-y-5">
                {/* Location */}
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-slate-700">Location</h3>
                  <MultiSelectCheckbox
                    options={locationOptions}
                    selected={urlLocations}
                    onChange={values => updateFilters({ locations: values })}
                  />
                </div>
                
                {/* Category */}
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-slate-700">Category</h3>
                  <MultiSelectCheckbox
                    options={categoryOptions}
                    selected={urlCategories}
                    onChange={values => updateFilters({ categories: values })}
                  />
                </div>
                
                {/* Work Mode */}
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-slate-700">Work Mode</h3>
                  <MultiSelectCheckbox
                    options={workModeOptions}
                    selected={urlWorkModes}
                    onChange={values => updateFilters({ workModes: values })}
                  />
                </div>
                
                {/* Duration */}
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-slate-700">Duration</h3>
                  <MultiSelectCheckbox
                    options={durationOptions}
                    selected={urlDurations}
                    onChange={values => updateFilters({ durations: values })}
                  />
                </div>
                
                {/* With Stipend */}
                <div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={urlWithStipend}
                      onChange={e => updateFilters({ withStipend: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500"
                    />
                    <span className="text-sm font-medium text-slate-700">Only Paid Internships</span>
                  </label>
                </div>
              </div>
            </div>
          </aside>
          
          {/* Results */}
          <div>
            {/* Active filters chips */}
            {hasActiveFilters && (
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">Active Filters:</span>
                {urlSearch && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
                    Search: {urlSearch}
                    <X className="h-3 w-3 cursor-pointer" onClick={() => updateFilters({ q: '' })} />
                  </span>
                )}
                {urlLocations.map(loc => (
                  <span key={loc} className="inline-flex items-center gap-1.5 rounded-full bg-purple-100 px-3 py-1 text-xs font-semibold text-purple-700">
                    {loc}
                    <X className="h-3 w-3 cursor-pointer" onClick={() => updateFilters({ locations: urlLocations.filter(l => l !== loc) })} />
                  </span>
                ))}
                {urlCategories.map(cat => (
                  <span key={cat} className="inline-flex items-center gap-1.5 rounded-full bg-pink-100 px-3 py-1 text-xs font-semibold text-pink-700">
                    {cat}
                    <X className="h-3 w-3 cursor-pointer" onClick={() => updateFilters({ categories: urlCategories.filter(c => c !== cat) })} />
                  </span>
                ))}
              </div>
            )}
            
            {isInternshipsLoading ? (
              <div className="flex min-h-[300px] items-center justify-center rounded-2xl border border-slate-200 bg-white p-10 text-sm text-slate-500">
                Loading internships...
              </div>
            ) : internshipsLoadError ? (
              <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-rose-200 bg-white p-10 text-center">
                <p className="text-sm text-rose-700">Internships could not be loaded.</p>
                <button
                  type="button"
                  onClick={() => setInternshipsReloadKey((key) => key + 1)}
                  className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Retry
                </button>
              </div>
            ) : sortedInternships.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3">
                {sortedInternships.map(internship => (
                  <InternshipCard key={internship.id} internship={internship} />
                ))}
              </div>
            ) : (
              <div className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-10 text-center">
                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-indigo-50 to-purple-50">
                  <Briefcase className="h-8 w-8 text-indigo-500" />
                </div>
                <h3 className="font-display text-xl font-bold text-slate-900">No Internships Found</h3>
                <p className="mt-2 max-w-sm text-sm text-slate-600">
                  {hasActiveFilters
                    ? 'Try adjusting your filters or search query to find more results.'
                    : 'No internships are currently available. Check back soon!'}
                </p>
                {hasActiveFilters && (
                  <button
                    onClick={clearAllFilters}
                    className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 transition-colors"
                  >
                    Clear All Filters
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Mobile Filter Drawer */}
      {isFilterDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setIsFilterDrawerOpen(false)} />
          <div className="absolute bottom-0 left-0 right-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-white p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">Filters</h2>
              <button onClick={() => setIsFilterDrawerOpen(false)}>
                <X className="h-6 w-6 text-slate-500" />
              </button>
            </div>
            
            <div className="space-y-5">
              {/* Location */}
              <div>
                <h3 className="mb-2 text-sm font-semibold text-slate-700">Location</h3>
                <MultiSelectCheckbox
                  options={locationOptions}
                  selected={urlLocations}
                  onChange={values => updateFilters({ locations: values })}
                />
              </div>
              
              {/* Category */}
              <div>
                <h3 className="mb-2 text-sm font-semibold text-slate-700">Category</h3>
                <MultiSelectCheckbox
                  options={categoryOptions}
                  selected={urlCategories}
                  onChange={values => updateFilters({ categories: values })}
                />
              </div>
              
              {/* Work Mode */}
              <div>
                <h3 className="mb-2 text-sm font-semibold text-slate-700">Work Mode</h3>
                <MultiSelectCheckbox
                  options={workModeOptions}
                  selected={urlWorkModes}
                  onChange={values => updateFilters({ workModes: values })}
                />
              </div>
              
              {/* Duration */}
              <div>
                <h3 className="mb-2 text-sm font-semibold text-slate-700">Duration</h3>
                <MultiSelectCheckbox
                  options={durationOptions}
                  selected={urlDurations}
                  onChange={values => updateFilters({ durations: values })}
                />
              </div>
              
              {/* With Stipend */}
              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={urlWithStipend}
                    onChange={e => updateFilters({ withStipend: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500"
                  />
                  <span className="text-sm font-medium text-slate-700">Only Paid Internships</span>
                </label>
              </div>
            </div>
            
            <div className="mt-6 flex gap-3">
              <button
                onClick={clearAllFilters}
                className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Clear All
              </button>
              <button
                onClick={() => setIsFilterDrawerOpen(false)}
                className="flex-1 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function WalkInsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [publishedWalkIns, setPublishedWalkIns] = useState<WalkInInterview[]>([]);
  const [isWalkInsLoading, setIsWalkInsLoading] = useState(true);
  const [walkInsLoadError, setWalkInsLoadError] = useState(false);
  const [walkInsReloadKey, setWalkInsReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsWalkInsLoading(true);
    setWalkInsLoadError(false);
    apiClient.get<{ items: WalkInInterview[] }>('/walk-ins')
      .then(({ data }) => {
        if (active) setPublishedWalkIns(data.items);
      })
      .catch((error: unknown) => {
        console.error('Unable to load public walk-in interviews.', error);
        if (active) {
          setPublishedWalkIns([]);
          setWalkInsLoadError(true);
        }
      })
      .finally(() => {
        if (active) setIsWalkInsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [walkInsReloadKey]);
  
  // Parse URL params
  const urlSearch = searchParams.get('q') || '';
  const urlCities = searchParams.get('cities')?.split(',').filter(Boolean) || [];
  const urlCategories = searchParams.get('categories')?.split(',').filter(Boolean) || [];
  const urlExperience = searchParams.get('experience')?.split(',').filter(Boolean) || [];
  const urlSort = searchParams.get('sort') || 'date-asc';
  
  const updateFilters = useCallback((updates: Record<string, string | string[] | boolean>) => {
    const newParams = new URLSearchParams(searchParams);
    
    Object.entries(updates).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        if (value.length > 0) {
          newParams.set(key, value.join(','));
        } else {
          newParams.delete(key);
        }
      } else if (value === '' || value === false) {
        newParams.delete(key);
      } else {
        newParams.set(key, String(value));
      }
    });
    
    setSearchParams(newParams);
  }, [searchParams, setSearchParams]);
  
  // Filter logic
  const filteredWalkIns = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    let results = publishedWalkIns.filter(w => {
      // Only show published and upcoming interviews
      if (w.status !== 'published') return false;
      const interviewDate = new Date(w.interviewDate);
      return interviewDate >= today;
    });
    
    // Search filter
    if (urlSearch.trim()) {
      const query = urlSearch.toLowerCase();
      results = results.filter(
        w =>
          w.title.toLowerCase().includes(query) ||
          w.companyName.toLowerCase().includes(query) ||
          w.city.toLowerCase().includes(query) ||
          w.venue.toLowerCase().includes(query) ||
          w.requiredSkills.some(skill => skill.toLowerCase().includes(query))
      );
    }
    
    // City filter
    if (urlCities.length > 0) {
      results = results.filter(w => urlCities.includes(w.city));
    }
    
    // Category filter
    if (urlCategories.length > 0) {
      results = results.filter(w => w.category && urlCategories.includes(w.category));
    }
    
    // Experience filter
    if (urlExperience.length > 0) {
      results = results.filter(w => {
        const expMatch = w.experienceRange.match(/\d+/);
        if (!expMatch) return urlExperience.includes('0-2');
        const years = parseInt(expMatch[0], 10);
        return urlExperience.some(bracket => {
          if (bracket === '0-2') return years >= 0 && years <= 2;
          if (bracket === '3-5') return years >= 3 && years <= 5;
          if (bracket === '5+') return years > 5;
          return false;
        });
      });
    }
    
    return results;
  }, [publishedWalkIns, urlSearch, urlCities, urlCategories, urlExperience]);
  
  // Sort logic
  const sortedWalkIns = useMemo(() => {
    const copy = [...filteredWalkIns];
    
    if (urlSort === 'date-asc') {
      copy.sort((a, b) => new Date(a.interviewDate).getTime() - new Date(b.interviewDate).getTime());
    } else if (urlSort === 'date-desc') {
      copy.sort((a, b) => new Date(b.interviewDate).getTime() - new Date(a.interviewDate).getTime());
    } else if (urlSort === 'posted') {
      copy.sort((a, b) => {
        const aDate = a.postedDate ? new Date(a.postedDate).getTime() : 0;
        const bDate = b.postedDate ? new Date(b.postedDate).getTime() : 0;
        return bDate - aDate;
      });
    }
    
    return copy;
  }, [filteredWalkIns, urlSort]);
  
  // Extract unique filter values
  const allCities = useMemo(() => [...new Set(publishedWalkIns.map(w => w.city))].sort(), [publishedWalkIns]);
  const allCategories = useMemo(() => [...new Set(publishedWalkIns.map(w => w.category).filter(Boolean))].sort(), [publishedWalkIns]);
  
  const cityOptions = useMemo(() => allCities.map(city => ({ value: city, label: city })), [allCities]);
  const categoryOptions = useMemo(() => allCategories.map(cat => ({ value: cat!, label: cat! })), [allCategories]);
  const experienceOptions = [
    { value: '0-2', label: '0-2 years' },
    { value: '3-5', label: '3-5 years' },
    { value: '5+', label: '5+ years' },
  ];
  
  const clearAllFilters = () => {
    setSearchParams(new URLSearchParams());
  };
  
  const hasActiveFilters = urlSearch || urlCities.length > 0 || urlCategories.length > 0 || urlExperience.length > 0;
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-orange-50/30">
      {/* Hero Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-orange-600 via-amber-600 to-yellow-500 py-12">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCI+PHBhdGggZD0iTTM2IDM0YzAtMiAyLTQgNC00czQgMSA0IDMtMiA0LTQgNC00LTItNC00eiIvPjwvZz48L2c+PC9zdmc+')] opacity-40" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav className="mb-4 flex items-center gap-2 text-sm text-orange-200">
            <Link to={ROUTES.HOME} className="hover:text-white transition-colors">Home</Link>
            <span>/</span>
            <span className="text-white font-medium">Walk-in Interviews</span>
          </nav>
          
          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            Walk-in Interview Events
          </h1>
          <p className="mt-2 text-base text-orange-100 max-w-2xl">
            {sortedWalkIns.length} upcoming walk-in interviews across India. Walk in with your resume and get interviewed on the spot.
          </p>
        </div>
      </div>
      
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Search and Sort Bar */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1 max-w-xl">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search walk-ins, companies, cities, or skills..."
                value={urlSearch}
                onChange={e => updateFilters({ q: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-12 pr-4 text-sm shadow-sm transition-all focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100"
              />
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <select
              value={urlSort}
              onChange={e => updateFilters({ sort: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-300 focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100"
            >
              <option value="date-asc">Upcoming First</option>
              <option value="date-desc">Latest Announced</option>
              <option value="posted">Recently Posted</option>
            </select>
            
            <button
              onClick={() => setIsFilterDrawerOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2.5 text-sm font-semibold text-orange-700 transition-all hover:bg-orange-100 lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
              {hasActiveFilters && <span className="rounded-full bg-orange-600 px-1.5 py-0.5 text-xs text-white">•</span>}
            </button>
          </div>
        </div>
        
        {/* Two-column layout: Filters (left) + Results (right) */}
        <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
          {/* Desktop Sidebar Filters */}
          <aside className="hidden lg:block space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-slate-900">Filters</h2>
                {hasActiveFilters && (
                  <button
                    onClick={clearAllFilters}
                    className="text-xs font-semibold text-orange-600 hover:text-orange-700"
                  >
                    Clear All
                  </button>
                )}
              </div>
              
              <div className="space-y-5">
                {/* City */}
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-slate-700">City</h3>
                  <MultiSelectCheckbox
                    options={cityOptions}
                    selected={urlCities}
                    onChange={values => updateFilters({ cities: values })}
                  />
                </div>
                
                {/* Category */}
                {categoryOptions.length > 0 && (
                  <div>
                    <h3 className="mb-2 text-sm font-semibold text-slate-700">Category</h3>
                    <MultiSelectCheckbox
                      options={categoryOptions}
                      selected={urlCategories}
                      onChange={values => updateFilters({ categories: values })}
                    />
                  </div>
                )}
                
                {/* Experience */}
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-slate-700">Experience</h3>
                  <MultiSelectCheckbox
                    options={experienceOptions}
                    selected={urlExperience}
                    onChange={values => updateFilters({ experience: values })}
                  />
                </div>
              </div>
            </div>
          </aside>
          
          {/* Results */}
          <div>
            {/* Active filters chips */}
            {hasActiveFilters && (
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">Active Filters:</span>
                {urlSearch && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-700">
                    Search: {urlSearch}
                    <X className="h-3 w-3 cursor-pointer" onClick={() => updateFilters({ q: '' })} />
                  </span>
                )}
                {urlCities.map(city => (
                  <span key={city} className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                    {city}
                    <X className="h-3 w-3 cursor-pointer" onClick={() => updateFilters({ cities: urlCities.filter(c => c !== city) })} />
                  </span>
                ))}
                {urlCategories.map(cat => (
                  <span key={cat} className="inline-flex items-center gap-1.5 rounded-full bg-yellow-100 px-3 py-1 text-xs font-semibold text-yellow-700">
                    {cat}
                    <X className="h-3 w-3 cursor-pointer" onClick={() => updateFilters({ categories: urlCategories.filter(c => c !== cat) })} />
                  </span>
                ))}
              </div>
            )}
            
            {isWalkInsLoading ? (
              <div className="flex min-h-[300px] items-center justify-center rounded-2xl border border-slate-200 bg-white p-10 text-sm text-slate-500">
                Loading walk-in interviews...
              </div>
            ) : walkInsLoadError ? (
              <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-rose-200 bg-white p-10 text-center">
                <p className="text-sm text-rose-700">Walk-in interviews could not be loaded.</p>
                <button
                  type="button"
                  onClick={() => setWalkInsReloadKey((key) => key + 1)}
                  className="mt-4 rounded-xl bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700"
                >
                  Retry
                </button>
              </div>
            ) : sortedWalkIns.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-2">
                {sortedWalkIns.map(walkIn => (
                  <WalkInCard key={walkIn.id} walkIn={walkIn} />
                ))}
              </div>
            ) : (
              <div className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-10 text-center">
                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-orange-50 to-amber-50">
                  <Users className="h-8 w-8 text-orange-500" />
                </div>
                <h3 className="font-display text-xl font-bold text-slate-900">No Walk-in Interviews Found</h3>
                <p className="mt-2 max-w-sm text-sm text-slate-600">
                  {hasActiveFilters
                    ? 'Try adjusting your filters or search query to find more results.'
                    : 'No upcoming walk-in interviews are currently scheduled. Check back soon!'}
                </p>
                {hasActiveFilters && (
                  <button
                    onClick={clearAllFilters}
                    className="mt-5 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-700 transition-colors"
                  >
                    Clear All Filters
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Mobile Filter Drawer */}
      {isFilterDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setIsFilterDrawerOpen(false)} />
          <div className="absolute bottom-0 left-0 right-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-white p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">Filters</h2>
              <button onClick={() => setIsFilterDrawerOpen(false)}>
                <X className="h-6 w-6 text-slate-500" />
              </button>
            </div>
            
            <div className="space-y-5">
              {/* City */}
              <div>
                <h3 className="mb-2 text-sm font-semibold text-slate-700">City</h3>
                <MultiSelectCheckbox
                  options={cityOptions}
                  selected={urlCities}
                  onChange={values => updateFilters({ cities: values })}
                />
              </div>
              
              {/* Category */}
              {categoryOptions.length > 0 && (
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-slate-700">Category</h3>
                  <MultiSelectCheckbox
                    options={categoryOptions}
                    selected={urlCategories}
                    onChange={values => updateFilters({ categories: values })}
                  />
                </div>
              )}
              
              {/* Experience */}
              <div>
                <h3 className="mb-2 text-sm font-semibold text-slate-700">Experience</h3>
                <MultiSelectCheckbox
                  options={experienceOptions}
                  selected={urlExperience}
                  onChange={values => updateFilters({ experience: values })}
                />
              </div>
            </div>
            
            <div className="mt-6 flex gap-3">
              <button
                onClick={clearAllFilters}
                className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Clear All
              </button>
              <button
                onClick={() => setIsFilterDrawerOpen(false)}
                className="flex-1 rounded-xl bg-orange-600 px-4 py-3 text-sm font-bold text-white hover:bg-orange-700"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

type InternshipCompanySummary = Pick<
  Company,
  'id' | 'slug' | 'name' | 'logo' | 'industry' | 'website' | 'headquarters' | 'size' | 'foundedYear' | 'description' | 'isVerified'
>;

export function InternshipDetailsPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [isRedirectDialogOpen, setIsRedirectDialogOpen] = useState(false);
  const [internship, setInternship] = useState<Internship | null>(null);
  const [company, setCompany] = useState<InternshipCompanySummary>();
  const [similarInternships, setSimilarInternships] = useState<Internship[]>([]);
  const [isInternshipLoading, setIsInternshipLoading] = useState(true);
  const [internshipLoadError, setInternshipLoadError] = useState(false);

  useEffect(() => {
    if (!slug) {
      setIsInternshipLoading(false);
      return;
    }

    let active = true;
    setIsInternshipLoading(true);
    setInternshipLoadError(false);
    setInternship(null);
    apiClient.get<{
      item: Internship;
      company: InternshipCompanySummary;
      similarInternships: Internship[];
    }>(`/internships/${encodeURIComponent(slug)}`)
      .then(({ data }) => {
        if (!active) return;
        setInternship(data.item);
        setCompany(data.company);
        setSimilarInternships(data.similarInternships);
      })
      .catch((error: unknown) => {
        console.error('Unable to load internship details.', error);
        if (!active) return;
        setInternship(null);
        setCompany(undefined);
        setSimilarInternships([]);
        if (!isAxiosError(error) || error.response?.status !== 404) {
          setInternshipLoadError(true);
        }
      })
      .finally(() => {
        if (active) setIsInternshipLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);
  
  // Set page title for SEO
  useEffect(() => {
    if (internship) {
      document.title = `${internship.title} at ${internship.companyName} | Digital Ads`;
      updateMetaTags({
        title: `${internship.title} at ${internship.companyName}`,
        description: `${internship.title} - ${internship.duration} internship at ${internship.companyName}. Stipend: ${internship.stipend}. Location: ${internship.location}.`,
        image: internship.companyLogo,
        url: window.location.href,
        type: 'article',
      });
    } else {
      document.title = 'Internship Not Found | Digital Ads';
    }
    return () => {
      document.title = 'Digital Ads — Job Discovery Portal';
      cleanupMetaTags();
    };
  }, [internship]);
  
  // Check internship expiration
  const isExpired = useMemo(() => {
    if (!internship) return false;
    if (internship.status === 'expired') return true;
    const deadline = new Date(internship.applicationDeadline);
    return deadline < new Date();
  }, [internship]);

  const hasValidUrl = isValidExternalUrl(internship?.officialApplicationUrl);

  if (isInternshipLoading) {
    return <div className="flex min-h-[60vh] items-center justify-center text-sm text-slate-500">Loading internship...</div>;
  }

  if (internshipLoadError) {
    return <div className="flex min-h-[60vh] items-center justify-center px-4 text-center text-sm text-rose-700">Unable to load this internship. Please check your connection and try again.</div>;
  }

  // Internship not found
  if (!internship) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-white px-4 text-center">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-indigo-100 to-purple-200">
          <Briefcase className="h-9 w-9 text-indigo-600" />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Internship Not Found</h1>
        <p className="mt-3 max-w-md text-sm text-slate-600">
          This internship opportunity doesn't exist or has been removed.
        </p>
        <Link
          to={ROUTES.INTERNSHIPS}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 transition-all hover:from-indigo-700 hover:to-purple-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Browse All Internships
        </Link>
      </div>
    );
  }

  // Unpublished internship
  if (internship.status === 'draft' || internship.status === 'archived') {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-white px-4 text-center">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-indigo-100 to-purple-200">
          <Briefcase className="h-9 w-9 text-indigo-600" />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Internship Not Available</h1>
        <p className="mt-3 max-w-md text-sm text-slate-600">
          This internship opportunity is currently unavailable.
        </p>
        <Link
          to={ROUTES.INTERNSHIPS}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 transition-all hover:from-indigo-700 hover:to-purple-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Browse All Internships
        </Link>
      </div>
    );
  }

  const internshipUrl = window.location.href;

  const handleConfirmRedirect = () => {
    setIsRedirectDialogOpen(false);
    const recorded = recordExternalClick({
      entityType: 'internship',
      entityId: internship.id,
      targetUrl: internship.officialApplicationUrl,
    }, true);
    if (!recorded) return;
    window.open(internship.officialApplicationUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-purple-50/30">
      {/* External Redirect Dialog */}
      <ExternalRedirectDialog
        isOpen={isRedirectDialogOpen}
        companyName={internship.companyName}
        targetUrl={internship.officialApplicationUrl}
        onConfirm={handleConfirmRedirect}
        onCancel={() => setIsRedirectDialogOpen(false)}
      />

      {/* Gradient page header band */}
      <div className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 py-10">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCI+PHBhdGggZD0iTTM2IDM0YzAtMiAyLTQgNC00czQgMSA0IDMtMiA0LTQgNC00LTItNC00eiIvPjwvZz48L2c+PC9zdmc+')] opacity-40" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <nav className="mb-5 flex items-center gap-2 text-sm text-indigo-200">
            <Link to={ROUTES.HOME} className="hover:text-white transition-colors">Home</Link>
            <span>/</span>
            <Link to={ROUTES.INTERNSHIPS} className="hover:text-white transition-colors">Internships</Link>
            <span>/</span>
            <span className="text-white font-medium truncate max-w-xs">{internship.title}</span>
          </nav>

          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-5">
              {/* Company logo */}
              <div className="relative shrink-0">
                <div className="absolute -inset-1 rounded-2xl bg-white/20 blur-sm" />
                <img
                  src={internship.companyLogo}
                  alt={internship.companyName}
                  className="relative h-16 w-16 rounded-2xl border-2 border-white/30 bg-white shadow-lg"
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  {company?.isVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-400/20 border border-green-300/50 px-2.5 py-0.5 text-xs font-bold text-green-200">
                      <CheckCircle className="h-3 w-3" /> Verified Company
                    </span>
                  )}
                  {isExpired && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-400/20 border border-red-300/50 px-2.5 py-0.5 text-xs font-bold text-red-200">
                      <AlertTriangle className="h-3 w-3" /> Expired
                    </span>
                  )}
                </div>
                <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                  {internship.title}
                </h1>
                <p className="mt-1 font-medium text-indigo-200">{internship.companyName}</p>
              </div>
            </div>

            {/* Header action buttons (desktop) */}
            <div className="hidden sm:flex items-center gap-3">
              <ShareJobButton jobTitle={internship.title} jobUrl={internshipUrl} />
            </div>
          </div>

          {/* Quick meta row */}
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-indigo-200">
            <span className="flex items-center gap-1.5">
              <IndianRupee className="h-4 w-4 text-indigo-300" />
              {internship.stipend}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-indigo-300" />
              {internship.duration}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-indigo-300" />
              {internship.location}
            </span>
            <span className="flex items-center gap-1.5">
              <Building2 className="h-4 w-4 text-indigo-300" />
              {internship.workMode}
            </span>
            <span className="flex items-center gap-1.5">
              <Award className="h-4 w-4 text-indigo-300" />
              {internship.category}
            </span>
          </div>

          {/* Mobile action buttons */}
          <div className="mt-5 flex items-center gap-3 sm:hidden">
            <ShareJobButton jobTitle={internship.title} jobUrl={internshipUrl} />
          </div>
        </div>
      </div>

      {/* Main content area */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Back button */}
        <button
          onClick={() => navigate(-1)}
          className="mb-8 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 shadow-sm hover:border-indigo-300 hover:text-indigo-600 transition-all"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Internships
        </button>

        {/* Two-column layout */}
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          {/* ─── LEFT COLUMN ─── */}
          <div className="space-y-8 min-w-0">

            {/* Expired banner */}
            {isExpired && (
              <div className="flex items-start gap-4 rounded-2xl border border-red-200 bg-red-50 p-5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <h3 className="font-bold text-red-900">Application Period Closed</h3>
                  <p className="mt-1 text-sm text-red-700">
                    The application deadline for this internship was{' '}
                    <strong>{internship.applicationDeadline}</strong>. This position is no longer accepting
                    applications.
                  </p>
                  <Link
                    to={`${ROUTES.INTERNSHIPS}?categories=${encodeURIComponent(internship.category)}`}
                    className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-red-700 hover:text-red-900 underline underline-offset-2"
                  >
                    Browse {internship.category} internships <ArrowLeft className="h-3.5 w-3.5 rotate-180" />
                  </Link>
                </div>
              </div>
            )}

            {/* About the Internship */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 p-6 pb-5">
                <h2 className="font-display text-xl font-bold text-slate-900">About the Internship</h2>
                <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500" />
              </div>
              <div className="p-6 pt-5">
                <p className="text-sm leading-7 text-slate-600">
                  Join {internship.companyName} as a {internship.title} for a {internship.duration} internship. 
                  This is a {internship.workMode.toLowerCase()} opportunity based in {internship.location}. 
                  Gain hands-on experience in {internship.category.toLowerCase()} and work with industry professionals.
                </p>
              </div>
            </section>

            {/* Required Skills */}
            {internship.requiredSkills.length > 0 && (
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-6 pb-5">
                  <h2 className="font-display text-xl font-bold text-slate-900">Required Skills</h2>
                  <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-purple-500 to-pink-500" />
                </div>
                <div className="p-6 pt-5">
                  <div className="flex flex-wrap gap-2.5">
                    {internship.requiredSkills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-purple-50 px-3.5 py-1.5 text-sm font-semibold text-indigo-700 transition-all hover:border-indigo-400"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* Additional Information */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 p-6 pb-5">
                <h2 className="font-display text-xl font-bold text-slate-900">Internship Details</h2>
                <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-pink-500 to-orange-500" />
              </div>
              <div className="grid gap-4 p-6 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Stipend</p>
                  <p className="mt-1.5 font-semibold text-slate-900">{internship.stipend}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Duration</p>
                  <p className="mt-1.5 font-semibold text-slate-900">{internship.duration}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Work Mode</p>
                  <p className="mt-1.5 font-semibold text-slate-900">{internship.workMode}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Location</p>
                  <p className="mt-1.5 font-semibold text-slate-900">{internship.location}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Posted Date</p>
                  <p className="mt-1.5 font-semibold text-slate-900">{internship.postedDate}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Application Deadline</p>
                  <p className={`mt-1.5 font-semibold ${isExpired ? 'text-red-600' : 'text-slate-900'}`}>
                    {internship.applicationDeadline}
                    {isExpired && ' (Closed)'}
                  </p>
                </div>
              </div>
            </section>

            {/* Company Info Card */}
            {company && (
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="h-1 w-full bg-gradient-to-r from-emerald-400 via-teal-500 to-cyan-500" />
                <div className="border-b border-slate-100 p-6 pb-5">
                  <h2 className="font-display text-xl font-bold text-slate-900">About the Company</h2>
                  <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500" />
                </div>
                <div className="p-6 pt-5">
                  <div className="flex items-start gap-4">
                    <img
                      src={company.logo}
                      alt={company.name}
                      className="h-14 w-14 rounded-xl border border-slate-100 shadow-sm shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-lg font-bold text-slate-900">{company.name}</h3>
                        {company.isVerified && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-700">
                            <CheckCircle className="h-3 w-3" /> Verified
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-sm text-slate-500">{company.industry}</p>
                    </div>
                  </div>

                  <p className="mt-4 text-sm leading-7 text-slate-600">{company.description}</p>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <Link
                      to={`/companies/${company.slug}`}
                      className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 transition-all hover:bg-emerald-100"
                    >
                      <Building2 className="h-4 w-4" />
                      View Company Profile
                    </Link>
                    {company.website && (
                      <a
                        href={company.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-all hover:border-slate-300 hover:bg-slate-50"
                      >
                        <Globe className="h-4 w-4" />
                        Company Website
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* Mobile Apply CTA */}
            <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-purple-50 p-5 lg:hidden">
              <h3 className="font-display text-lg font-bold text-slate-900">Ready to Apply?</h3>
              <p className="mt-1.5 text-sm text-slate-600">
                You'll be redirected to {internship.companyName}'s official application page.
              </p>
              <div className="mt-4 flex gap-3">
                {isExpired ? (
                  <div className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-200 px-5 py-3.5 text-sm font-bold text-slate-500">
                    <AlertTriangle className="h-4 w-4" />
                    Application Closed
                  </div>
                ) : !hasValidUrl ? (
                  <div className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-200 px-5 py-3.5 text-sm font-bold text-slate-500">
                    Application Unavailable
                  </div>
                ) : (
                  <button
                    onClick={() => setIsRedirectDialogOpen(true)}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 transition-all hover:from-indigo-700 hover:to-purple-700 active:scale-95"
                  >
                    Apply Now
                    <ExternalLink className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* ─── RIGHT COLUMN (Sticky Sidebar) ─── */}
          <div className="hidden lg:block">
            <div className="sticky top-6 space-y-6">
              
              {/* Apply Now Card */}
              <div className="overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-lg">
                <div className="bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 p-5 text-white">
                  <h3 className="font-display text-lg font-bold">Apply for this Internship</h3>
                  <p className="mt-1 text-sm text-indigo-100">
                    via {internship.companyName}'s official website
                  </p>
                </div>
                <div className="p-5">
                  {isExpired ? (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center">
                      <AlertTriangle className="mx-auto mb-2 h-8 w-8 text-red-500" />
                      <p className="font-semibold text-red-900">Application Closed</p>
                      <p className="mt-1 text-xs text-red-700">
                        Deadline was {internship.applicationDeadline}
                      </p>
                    </div>
                  ) : !hasValidUrl ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-center">
                      <AlertTriangle className="mx-auto mb-2 h-8 w-8 text-amber-500" />
                      <p className="font-semibold text-amber-900">Application Unavailable</p>
                      <p className="mt-1 text-xs text-amber-700">
                        The application link is currently unavailable.
                      </p>
                    </div>
                  ) : (
                    <button
                      onClick={() => setIsRedirectDialogOpen(true)}
                      className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4 text-base font-bold text-white shadow-lg shadow-indigo-500/30 transition-all hover:from-indigo-700 hover:to-purple-700 active:scale-[0.98]"
                    >
                      Apply Now
                      <ExternalLink className="h-5 w-5" />
                    </button>
                  )}

                  <div className="mt-4 flex gap-2.5">
                    <ShareJobButton jobTitle={internship.title} jobUrl={internshipUrl} className="flex-1 justify-center" />
                  </div>

                  <p className="mt-4 text-center text-xs text-slate-500">
                    You will be redirected to the employer's official website to complete your application.
                  </p>
                </div>
              </div>

              {/* Internship Details Card */}
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-5 pb-4">
                  <h3 className="font-display text-base font-bold text-slate-900">Internship Details</h3>
                </div>
                <div className="divide-y divide-slate-50 p-2">
                  {[
                    { icon: <IndianRupee className="h-4 w-4 text-green-600" />, label: 'Stipend', value: internship.stipend, color: 'text-green-700' },
                    { icon: <Clock className="h-4 w-4 text-indigo-600" />, label: 'Duration', value: internship.duration, color: 'text-indigo-700' },
                    { icon: <MapPin className="h-4 w-4 text-purple-600" />, label: 'Location', value: internship.location, color: 'text-purple-700' },
                    { icon: <Building2 className="h-4 w-4 text-teal-600" />, label: 'Work Mode', value: internship.workMode, color: 'text-teal-700' },
                    { icon: <Award className="h-4 w-4 text-pink-600" />, label: 'Category', value: internship.category, color: 'text-pink-700' },
                    { icon: <Calendar className="h-4 w-4 text-orange-600" />, label: 'Deadline', value: internship.applicationDeadline, color: isExpired ? 'text-red-600 font-bold' : 'text-orange-700' },
                  ].map(({ icon, label, value, color }) => (
                    <div key={label} className="flex items-center gap-3 rounded-xl px-3 py-3">
                      <span className="shrink-0">{icon}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-slate-500">{label}</p>
                        <p className={`text-sm font-semibold ${color} truncate`}>{value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Similar Internships */}
        {similarInternships.length > 0 && (
          <div className="mt-16">
            <div className="mb-6">
              <h2 className="font-display text-2xl font-bold text-slate-900">Similar Internships</h2>
              <p className="mt-1 text-sm text-slate-600">Other opportunities you might be interested in</p>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {similarInternships.map(item => (
                <InternshipCard key={item.id} internship={item} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Mobile Sticky Bottom Apply Bar */}
      {!isExpired && hasValidUrl && (
        <div className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden shadow-2xl shadow-slate-900/10">
          <button
            onClick={() => setIsRedirectDialogOpen(true)}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4 text-base font-bold text-white shadow-lg shadow-indigo-500/25 transition-all active:scale-[0.98]"
          >
            Apply Now — {internship.companyName}
            <ExternalLink className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
}

type WalkInCompanySummary = Pick<
  Company,
  'id' | 'slug' | 'name' | 'logo' | 'industry' | 'website' | 'headquarters' | 'size' | 'foundedYear' | 'description' | 'isVerified'
>;

export function WalkInDetailsPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [isRedirectDialogOpen, setIsRedirectDialogOpen] = useState(false);
  const [walkIn, setWalkIn] = useState<WalkInInterview | null>(null);
  const [company, setCompany] = useState<WalkInCompanySummary>();
  const [relatedWalkIns, setRelatedWalkIns] = useState<WalkInInterview[]>([]);
  const [isWalkInLoading, setIsWalkInLoading] = useState(true);
  const [walkInLoadError, setWalkInLoadError] = useState(false);

  useEffect(() => {
    if (!slug) {
      setIsWalkInLoading(false);
      return;
    }

    let active = true;
    setIsWalkInLoading(true);
    setWalkInLoadError(false);
    setWalkIn(null);
    apiClient.get<{
      item: WalkInInterview;
      company: WalkInCompanySummary;
      relatedWalkIns: WalkInInterview[];
    }>(`/walk-ins/${encodeURIComponent(slug)}`)
      .then(({ data }) => {
        if (!active) return;
        setWalkIn(data.item);
        setCompany(data.company);
        setRelatedWalkIns(data.relatedWalkIns);
      })
      .catch((error: unknown) => {
        console.error('Unable to load walk-in interview details.', error);
        if (!active) return;
        setWalkIn(null);
        setCompany(undefined);
        setRelatedWalkIns([]);
        if (!isAxiosError(error) || error.response?.status !== 404) {
          setWalkInLoadError(true);
        }
      })
      .finally(() => {
        if (active) setIsWalkInLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);
  
  // Set page title for SEO
  useEffect(() => {
    if (walkIn) {
      document.title = `${walkIn.title} at ${walkIn.companyName} | Digital Ads`;
      updateMetaTags({
        title: `${walkIn.title} - Walk-in Interview at ${walkIn.companyName}`,
        description: `${walkIn.title} walk-in interview on ${walkIn.interviewDate} at ${walkIn.venue}, ${walkIn.city}. Time: ${walkIn.interviewTime}.`,
        image: walkIn.companyLogo,
        url: window.location.href,
        type: 'article',
      });
    } else {
      document.title = 'Walk-in Interview Not Found | Digital Ads';
    }
    return () => {
      document.title = 'Digital Ads — Job Discovery Portal';
      cleanupMetaTags();
    };
  }, [walkIn]);
  
  // Check walk-in expiration
  const isUpcoming = useMemo(() => {
    if (!walkIn) return false;
    const interviewDate = new Date(walkIn.interviewDate);
    return interviewDate >= new Date();
  }, [walkIn]);
  
  const isPastDeadline = useMemo(() => {
    if (!walkIn || !walkIn.lastDateToAttend) return false;
    return new Date(walkIn.lastDateToAttend) < new Date();
  }, [walkIn]);

  const hasValidUrl = isValidExternalUrl(walkIn?.officialNotificationUrl);

  if (isWalkInLoading) {
    return <div className="flex min-h-[60vh] items-center justify-center text-sm text-slate-500">Loading walk-in interview...</div>;
  }

  if (walkInLoadError) {
    return <div className="flex min-h-[60vh] items-center justify-center px-4 text-center text-sm text-rose-700">Unable to load this walk-in interview. Please check your connection and try again.</div>;
  }

  // Walk-in not found
  if (!walkIn) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-white px-4 text-center">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-orange-100 to-amber-200">
          <Users className="h-9 w-9 text-orange-600" />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Walk-in Interview Not Found</h1>
        <p className="mt-3 max-w-md text-sm text-slate-600">
          This walk-in interview event doesn't exist or has been removed.
        </p>
        <Link
          to={ROUTES.WALK_INS}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/30 transition-all hover:from-orange-700 hover:to-amber-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Browse All Walk-in Interviews
        </Link>
      </div>
    );
  }

  // Unpublished walk-in
  if (walkIn.status === 'draft' || walkIn.status === 'archived') {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-white px-4 text-center">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-orange-100 to-amber-200">
          <Users className="h-9 w-9 text-orange-600" />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Walk-in Interview Not Available</h1>
        <p className="mt-3 max-w-md text-sm text-slate-600">
          This walk-in interview event is currently unavailable.
        </p>
        <Link
          to={ROUTES.WALK_INS}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/30 transition-all hover:from-orange-700 hover:to-amber-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Browse All Walk-in Interviews
        </Link>
      </div>
    );
  }

  const walkInUrl = window.location.href;

  const handleConfirmRedirect = () => {
    setIsRedirectDialogOpen(false);
    const recorded = recordExternalClick({
      entityType: 'walk-in',
      entityId: walkIn.id,
      targetUrl: walkIn.officialNotificationUrl,
    }, true);
    if (!recorded) return;
    window.open(walkIn.officialNotificationUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-orange-50/30">
      {/* External Redirect Dialog */}
      <ExternalRedirectDialog
        isOpen={isRedirectDialogOpen}
        companyName={walkIn.companyName}
        targetUrl={walkIn.officialNotificationUrl}
        onConfirm={handleConfirmRedirect}
        onCancel={() => setIsRedirectDialogOpen(false)}
      />

      {/* Gradient page header band */}
      <div className="relative overflow-hidden bg-gradient-to-br from-orange-600 via-amber-600 to-yellow-500 py-10">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCI+PHBhdGggZD0iTTM2IDM0YzAtMiAyLTQgNC00czQgMSA0IDMtMiA0LTQgNC00LTItNC00eiIvPjwvZz48L2c+PC9zdmc+')] opacity-40" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <nav className="mb-5 flex items-center gap-2 text-sm text-orange-200">
            <Link to={ROUTES.HOME} className="hover:text-white transition-colors">Home</Link>
            <span>/</span>
            <Link to={ROUTES.WALK_INS} className="hover:text-white transition-colors">Walk-in Interviews</Link>
            <span>/</span>
            <span className="text-white font-medium truncate max-w-xs">{walkIn.title}</span>
          </nav>

          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-5">
              {/* Company logo */}
              <div className="relative shrink-0">
                <div className="absolute -inset-1 rounded-2xl bg-white/20 blur-sm" />
                <img
                  src={walkIn.companyLogo}
                  alt={walkIn.companyName}
                  className="relative h-16 w-16 rounded-2xl border-2 border-white/30 bg-white shadow-lg"
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  {company?.isVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-400/20 border border-green-300/50 px-2.5 py-0.5 text-xs font-bold text-green-200">
                      <CheckCircle className="h-3 w-3" /> Verified Company
                    </span>
                  )}
                  {(!isUpcoming || isPastDeadline) && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-400/20 border border-red-300/50 px-2.5 py-0.5 text-xs font-bold text-red-200">
                      <AlertTriangle className="h-3 w-3" /> {isPastDeadline ? 'Registration Closed' : 'Interview Completed'}
                    </span>
                  )}
                </div>
                <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                  {walkIn.title}
                </h1>
                <p className="mt-1 font-medium text-orange-200">{walkIn.companyName}</p>
              </div>
            </div>

            {/* Header action buttons (desktop) */}
            <div className="hidden sm:flex items-center gap-3">
              <ShareJobButton jobTitle={walkIn.title} jobUrl={walkInUrl} />
            </div>
          </div>

          {/* Quick meta row */}
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-orange-200">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-orange-300" />
              {walkIn.interviewDate}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-orange-300" />
              {walkIn.interviewTime}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-orange-300" />
              {walkIn.city}
            </span>
            <span className="flex items-center gap-1.5">
              <Users className="h-4 w-4 text-orange-300" />
              {walkIn.experienceRange}
            </span>
          </div>

          {/* Mobile action buttons */}
          <div className="mt-5 flex items-center gap-3 sm:hidden">
            <ShareJobButton jobTitle={walkIn.title} jobUrl={walkInUrl} />
          </div>
        </div>
      </div>

      {/* Main content area */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Back button */}
        <button
          onClick={() => navigate(-1)}
          className="mb-8 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 shadow-sm hover:border-orange-300 hover:text-orange-600 transition-all"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Walk-in Interviews
        </button>

        {/* Two-column layout */}
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          {/* ─── LEFT COLUMN ─── */}
          <div className="space-y-8 min-w-0">

            {/* Expired/Closed banner */}
            {(!isUpcoming || isPastDeadline) && (
              <div className="flex items-start gap-4 rounded-2xl border border-red-200 bg-red-50 p-5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <h3 className="font-bold text-red-900">
                    {isPastDeadline ? 'Registration Closed' : 'Interview Completed'}
                  </h3>
                  <p className="mt-1 text-sm text-red-700">
                    {isPastDeadline 
                      ? `The registration deadline was ${walkIn.lastDateToAttend}. This event is no longer accepting attendees.`
                      : `This walk-in interview was scheduled for ${walkIn.interviewDate} and has been completed.`
                    }
                  </p>
                  <Link
                    to={ROUTES.WALK_INS}
                    className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-red-700 hover:text-red-900 underline underline-offset-2"
                  >
                    Browse upcoming walk-in interviews <ArrowLeft className="h-3.5 w-3.5 rotate-180" />
                  </Link>
                </div>
              </div>
            )}

            {/* Event Details */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 p-6 pb-5">
                <h2 className="font-display text-xl font-bold text-slate-900">Event Details</h2>
                <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-orange-500 to-amber-500" />
              </div>
              <div className="p-6 pt-5 space-y-4">
                <div className="flex items-start gap-3">
                  <Calendar className="h-5 w-5 text-orange-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-slate-700">Interview Date</p>
                    <p className="mt-1 text-base font-bold text-slate-900">{walkIn.interviewDate}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-orange-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-slate-700">Time</p>
                    <p className="mt-1 text-base font-bold text-slate-900">{walkIn.interviewTime}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-orange-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-slate-700">Venue</p>
                    <p className="mt-1 text-base font-bold text-slate-900">{walkIn.venue}</p>
                    <p className="mt-0.5 text-sm text-slate-600">{walkIn.city}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Users className="h-5 w-5 text-orange-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-slate-700">Experience Required</p>
                    <p className="mt-1 text-base font-bold text-slate-900">{walkIn.experienceRange}</p>
                  </div>
                </div>
                {walkIn.contactPerson && (
                  <div className="flex items-start gap-3">
                    <Users className="h-5 w-5 text-orange-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-slate-700">Contact Person</p>
                      <p className="mt-1 text-base font-bold text-slate-900">{walkIn.contactPerson}</p>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Description */}
            {walkIn.description && (
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-6 pb-5">
                  <h2 className="font-display text-xl font-bold text-slate-900">About the Position</h2>
                  <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-amber-500 to-yellow-500" />
                </div>
                <div className="p-6 pt-5">
                  <p className="text-sm leading-7 text-slate-600">{walkIn.description}</p>
                </div>
              </section>
            )}

            {/* Required Skills */}
            {walkIn.requiredSkills.length > 0 && (
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-6 pb-5">
                  <h2 className="font-display text-xl font-bold text-slate-900">Required Skills</h2>
                  <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-yellow-500 to-orange-500" />
                </div>
                <div className="p-6 pt-5">
                  <div className="flex flex-wrap gap-2.5">
                    {walkIn.requiredSkills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200 bg-gradient-to-r from-orange-50 to-amber-50 px-3.5 py-1.5 text-sm font-semibold text-orange-700 transition-all hover:border-orange-400"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* Documents Required */}
            {walkIn.documentsRequired && walkIn.documentsRequired.length > 0 && (
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-6 pb-5">
                  <h2 className="font-display text-xl font-bold text-slate-900">Documents to Bring</h2>
                  <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-cyan-500 to-blue-500" />
                </div>
                <ul className="p-6 pt-5 space-y-3">
                  {walkIn.documentsRequired.map((doc, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-slate-600">
                      <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
                      {doc}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Interview Process */}
            {walkIn.interviewProcess && (
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-6 pb-5">
                  <h2 className="font-display text-xl font-bold text-slate-900">Interview Process</h2>
                  <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500" />
                </div>
                <div className="p-6 pt-5">
                  <p className="text-sm leading-7 text-slate-600">{walkIn.interviewProcess}</p>
                </div>
              </section>
            )}

            {/* Company Info Card */}
            {company && (
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="h-1 w-full bg-gradient-to-r from-emerald-400 via-teal-500 to-cyan-500" />
                <div className="border-b border-slate-100 p-6 pb-5">
                  <h2 className="font-display text-xl font-bold text-slate-900">About the Company</h2>
                  <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500" />
                </div>
                <div className="p-6 pt-5">
                  <div className="flex items-start gap-4">
                    <img
                      src={company.logo}
                      alt={company.name}
                      className="h-14 w-14 rounded-xl border border-slate-100 shadow-sm shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-lg font-bold text-slate-900">{company.name}</h3>
                        {company.isVerified && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-700">
                            <CheckCircle className="h-3 w-3" /> Verified
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-sm text-slate-500">{company.industry}</p>
                    </div>
                  </div>

                  <p className="mt-4 text-sm leading-7 text-slate-600">{company.description}</p>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <Link
                      to={`/companies/${company.slug}`}
                      className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 transition-all hover:bg-emerald-100"
                    >
                      <Building2 className="h-4 w-4" />
                      View Company Profile
                    </Link>
                    {company.website && (
                      <a
                        href={company.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-all hover:border-slate-300 hover:bg-slate-50"
                      >
                        <Globe className="h-4 w-4" />
                        Company Website
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* Mobile CTA */}
            <div className="rounded-2xl border border-orange-200 bg-gradient-to-br from-orange-50 to-amber-50 p-5 lg:hidden">
              <h3 className="font-display text-lg font-bold text-slate-900">View Official Notification</h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Get complete details from {walkIn.companyName}'s official notification.
              </p>
              <div className="mt-4 flex gap-3">
                {(!isUpcoming || isPastDeadline) ? (
                  <div className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-200 px-5 py-3.5 text-sm font-bold text-slate-500">
                    <AlertTriangle className="h-4 w-4" />
                    Event Closed
                  </div>
                ) : !hasValidUrl ? (
                  <div className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-200 px-5 py-3.5 text-sm font-bold text-slate-500">
                    Notification Unavailable
                  </div>
                ) : (
                  <button
                    onClick={() => setIsRedirectDialogOpen(true)}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-500/30 transition-all hover:from-orange-700 hover:to-amber-700 active:scale-95"
                  >
                    View Official Notification
                    <ExternalLink className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* ─── RIGHT COLUMN (Sticky Sidebar) ─── */}
          <div className="hidden lg:block">
            <div className="sticky top-6 space-y-6">
              
              {/* Official Notification Card */}
              <div className="overflow-hidden rounded-2xl border border-orange-200 bg-white shadow-lg">
                <div className="bg-gradient-to-br from-orange-600 via-amber-600 to-yellow-500 p-5 text-white">
                  <h3 className="font-display text-lg font-bold">Official Notification</h3>
                  <p className="mt-1 text-sm text-orange-100">
                    from {walkIn.companyName}
                  </p>
                </div>
                <div className="p-5">
                  {(!isUpcoming || isPastDeadline) ? (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center">
                      <AlertTriangle className="mx-auto mb-2 h-8 w-8 text-red-500" />
                      <p className="font-semibold text-red-900">Event Closed</p>
                      <p className="mt-1 text-xs text-red-700">
                        {isPastDeadline ? `Registration ended ${walkIn.lastDateToAttend}` : 'Interview completed'}
                      </p>
                    </div>
                  ) : !hasValidUrl ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-center">
                      <AlertTriangle className="mx-auto mb-2 h-8 w-8 text-amber-500" />
                      <p className="font-semibold text-amber-900">Notification Unavailable</p>
                      <p className="mt-1 text-xs text-amber-700">
                        The notification link is currently unavailable.
                      </p>
                    </div>
                  ) : (
                    <button
                      onClick={() => setIsRedirectDialogOpen(true)}
                      className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 px-6 py-4 text-base font-bold text-white shadow-lg shadow-orange-500/30 transition-all hover:from-orange-700 hover:to-amber-700 active:scale-[0.98]"
                    >
                      View Official Notification
                      <ExternalLink className="h-5 w-5" />
                    </button>
                  )}

                  <div className="mt-4 flex gap-2.5">
                    <ShareJobButton jobTitle={walkIn.title} jobUrl={walkInUrl} className="flex-1 justify-center" />
                  </div>

                  <p className="mt-4 text-center text-xs text-slate-500">
                    You will be redirected to the employer's official notification page.
                  </p>
                </div>
              </div>

              {/* Event Details Card */}
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-5 pb-4">
                  <h3 className="font-display text-base font-bold text-slate-900">Quick Info</h3>
                </div>
                <div className="divide-y divide-slate-50 p-2">
                  {[
                    { icon: <Calendar className="h-4 w-4 text-orange-600" />, label: 'Interview Date', value: walkIn.interviewDate, color: 'text-orange-700' },
                    { icon: <Clock className="h-4 w-4 text-amber-600" />, label: 'Time', value: walkIn.interviewTime, color: 'text-amber-700' },
                    { icon: <MapPin className="h-4 w-4 text-yellow-600" />, label: 'City', value: walkIn.city, color: 'text-yellow-700' },
                    { icon: <Users className="h-4 w-4 text-teal-600" />, label: 'Experience', value: walkIn.experienceRange, color: 'text-teal-700' },
                    ...(walkIn.salaryRange ? [{ icon: <IndianRupee className="h-4 w-4 text-green-600" />, label: 'Salary Range', value: walkIn.salaryRange, color: 'text-green-700' }] : []),
                    ...(walkIn.lastDateToAttend ? [{ icon: <Calendar className="h-4 w-4 text-pink-600" />, label: 'Last Date', value: walkIn.lastDateToAttend, color: isPastDeadline ? 'text-red-600 font-bold' : 'text-pink-700' }] : []),
                  ].map(({ icon, label, value, color }) => (
                    <div key={label} className="flex items-center gap-3 rounded-xl px-3 py-3">
                      <span className="shrink-0">{icon}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-slate-500">{label}</p>
                        <p className={`text-sm font-semibold ${color} truncate`}>{value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Related Walk-ins */}
        {relatedWalkIns.length > 0 && (
          <div className="mt-16">
            <div className="mb-6">
              <h2 className="font-display text-2xl font-bold text-slate-900">More Walk-in Interviews</h2>
              <p className="mt-1 text-sm text-slate-600">Other upcoming events you might be interested in</p>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {relatedWalkIns.map(item => (
                <WalkInCard key={item.id} walkIn={item} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Mobile Sticky Bottom Bar */}
      {isUpcoming && !isPastDeadline && hasValidUrl && (
        <div className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden shadow-2xl shadow-slate-900/10">
          <button
            onClick={() => setIsRedirectDialogOpen(true)}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 px-6 py-4 text-base font-bold text-white shadow-lg shadow-orange-500/25 transition-all active:scale-[0.98]"
          >
            View Official Notification
            <ExternalLink className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
}

export function CampaignsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [campaigns, setCampaigns] = useState<RecruitmentCampaign[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const ITEMS_PER_PAGE = 6;

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(false);
    apiClient.get<{ items: RecruitmentCampaign[] }>('/campaigns')
      .then(({ data }) => {
        if (active) setCampaigns(data.items);
      })
      .catch((error: unknown) => {
        console.error('Unable to load public campaigns.', error);
        if (active) {
          setCampaigns([]);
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

  const urlSearch = searchParams.get('q') || '';
  const urlLocations = searchParams.get('locations')?.split(',').filter(Boolean) || [];
  const urlModes = searchParams.get('modes')?.split(',').filter(Boolean) || [];
  const urlExperience = searchParams.get('experience')?.split(',').filter(Boolean) || [];
  const urlStatuses = searchParams.get('statuses')?.split(',').filter(Boolean) || [];
  const urlSort = searchParams.get('sort') || 'latest';
  const urlPage = parseInt(searchParams.get('page') || '1', 10);

  const updateFilters = useCallback((updates: Record<string, string | string[] | boolean | number>) => {
    const newParams = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        if (value.length > 0) newParams.set(key, value.join(','));
        else newParams.delete(key);
      } else if (value === '' || value === false || value === 0) {
        newParams.delete(key);
      } else {
        newParams.set(key, String(value));
      }
    });
    setSearchParams(newParams);
  }, [searchParams, setSearchParams]);

  const filteredCampaigns = useMemo(() => {
    let results = campaigns.filter(c => c.status === 'published');

    if (urlSearch.trim()) {
      const q = urlSearch.toLowerCase();
      results = results.filter(c =>
        c.title.toLowerCase().includes(q) ||
        c.companyName.toLowerCase().includes(q) ||
        c.locations.some(l => l.toLowerCase().includes(q)) ||
        c.jobRoles.some(r => r.toLowerCase().includes(q)) ||
        c.description.toLowerCase().includes(q)
      );
    }

    if (urlLocations.length > 0) {
      results = results.filter(c => c.locations.some(l => urlLocations.includes(l)));
    }

    if (urlModes.length > 0) {
      results = results.filter(c => urlModes.includes(c.recruitmentMode));
    }

    if (urlExperience.length > 0) {
      results = results.filter(c => {
        const rangeStr = c.experienceRange;
        const nums = rangeStr.match(/\d+/g)?.map(Number) || [];
        const minExp = nums[0] ?? 0;
        return urlExperience.some(bracket => {
          if (bracket === '0-2') return minExp <= 2;
          if (bracket === '3-5') return minExp >= 3 && minExp <= 5;
          if (bracket === '5+') return minExp >= 5;
          return false;
        });
      });
    }

    if (urlStatuses.length > 0) {
      results = results.filter(c => {
        const now = new Date();
        const start = new Date(c.startDate);
        const end = new Date(c.endDate);
        return urlStatuses.some(s => {
          if (s === 'upcoming') return start > now;
          if (s === 'active') return start <= now && end >= now;
          if (s === 'completed') return end < now;
          return false;
        });
      });
    }

    return results;
  }, [campaigns, urlSearch, urlLocations, urlModes, urlExperience, urlStatuses]);

  const sortedCampaigns = useMemo(() => {
    const copy = [...filteredCampaigns];
    if (urlSort === 'latest') {
      copy.sort((a, b) => new Date(b.postedDate).getTime() - new Date(a.postedDate).getTime());
    } else if (urlSort === 'upcoming') {
      copy.sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
    } else if (urlSort === 'closing') {
      copy.sort((a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime());
    }
    // Always put featured first
    copy.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0));
    return copy;
  }, [filteredCampaigns, urlSort]);

  const totalPages = Math.ceil(sortedCampaigns.length / ITEMS_PER_PAGE);
  const paginatedCampaigns = sortedCampaigns.slice((urlPage - 1) * ITEMS_PER_PAGE, urlPage * ITEMS_PER_PAGE);

  const allLocations = useMemo(() => [...new Set(campaigns.flatMap(c => c.locations))].sort(), [campaigns]);
  const locationOptions = useMemo(() => allLocations.map(l => ({ value: l, label: l })), [allLocations]);
  const modeOptions = [
    { value: 'Online', label: 'Online' },
    { value: 'Walk-in', label: 'Walk-in' },
    { value: 'Hybrid', label: 'Hybrid' },
  ];
  const expOptions = [
    { value: '0-2', label: '0-2 years' },
    { value: '3-5', label: '3-5 years' },
    { value: '5+', label: '5+ years' },
  ];
  const statusOptions = [
    { value: 'active', label: 'Active' },
    { value: 'upcoming', label: 'Upcoming' },
    { value: 'completed', label: 'Completed' },
  ];

  const hasActiveFilters = !!(urlSearch || urlLocations.length || urlModes.length || urlExperience.length || urlStatuses.length);

  const FilterPanel = () => (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-bold text-slate-900">Filters</h2>
        {hasActiveFilters && (
          <button onClick={() => setSearchParams(new URLSearchParams())} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">Clear All</button>
        )}
      </div>
      <div>
        <h3 className="mb-2 text-sm font-semibold text-slate-700">Location</h3>
        <MultiSelectCheckbox options={locationOptions} selected={urlLocations} onChange={v => updateFilters({ locations: v })} />
      </div>
      <div>
        <h3 className="mb-2 text-sm font-semibold text-slate-700">Recruitment Mode</h3>
        <MultiSelectCheckbox options={modeOptions} selected={urlModes} onChange={v => updateFilters({ modes: v })} />
      </div>
      <div>
        <h3 className="mb-2 text-sm font-semibold text-slate-700">Experience</h3>
        <MultiSelectCheckbox options={expOptions} selected={urlExperience} onChange={v => updateFilters({ experience: v })} />
      </div>
      <div>
        <h3 className="mb-2 text-sm font-semibold text-slate-700">Campaign Status</h3>
        <MultiSelectCheckbox options={statusOptions} selected={urlStatuses} onChange={v => updateFilters({ statuses: v })} />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30">
      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-blue-700 via-indigo-700 to-violet-700 py-14">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCI+PHBhdGggZD0iTTM2IDM0YzAtMiAyLTQgNC00czQgMSA0IDMtMiA0LTQgNC00LTItNC00eiIvPjwvZz48L2c+PC9zdmc+')] opacity-40" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav className="mb-4 flex items-center gap-2 text-sm text-indigo-200">
            <Link to={ROUTES.HOME} className="hover:text-white transition-colors">Home</Link>
            <span>/</span>
            <span className="text-white font-medium">Recruitment Campaigns</span>
          </nav>
          <div className="flex items-center gap-4 mb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
              <Megaphone className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">Recruitment Campaigns</h1>
              <p className="mt-1 text-indigo-200">{sortedCampaigns.length} campaigns across India</p>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative max-w-2xl">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={urlSearch}
              onChange={e => updateFilters({ q: e.target.value, page: 1 })}
              placeholder="Search campaigns, companies, roles, or locations..."
              className="w-full rounded-xl bg-white py-3.5 pl-12 pr-4 text-sm shadow-lg focus:outline-none focus:ring-2 focus:ring-indigo-300"
            />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Toolbar */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-600">
            Showing <span className="font-semibold text-slate-900">{paginatedCampaigns.length}</span> of{' '}
            <span className="font-semibold text-slate-900">{sortedCampaigns.length}</span> campaigns
          </p>
          <div className="flex items-center gap-3">
            <select
              value={urlSort}
              onChange={e => updateFilters({ sort: e.target.value, page: 1 })}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            >
              <option value="latest">Latest First</option>
              <option value="upcoming">Upcoming First</option>
              <option value="closing">Closing Soon</option>
            </select>
            <button
              onClick={() => setIsFilterDrawerOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
              {hasActiveFilters && <span className="rounded-full bg-indigo-600 px-1.5 py-0.5 text-xs text-white">•</span>}
            </button>
          </div>
        </div>

        {/* Active filter chips */}
        {hasActiveFilters && (
          <div className="mb-5 flex flex-wrap items-center gap-2">
            {urlSearch && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
                "{urlSearch}" <X className="h-3 w-3 cursor-pointer" onClick={() => updateFilters({ q: '' })} />
              </span>
            )}
            {urlLocations.map(l => (
              <span key={l} className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                {l} <X className="h-3 w-3 cursor-pointer" onClick={() => updateFilters({ locations: urlLocations.filter(x => x !== l) })} />
              </span>
            ))}
            {urlModes.map(m => (
              <span key={m} className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                {m} <X className="h-3 w-3 cursor-pointer" onClick={() => updateFilters({ modes: urlModes.filter(x => x !== m) })} />
              </span>
            ))}
          </div>
        )}

        {/* Layout */}
        <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
          <aside className="hidden lg:block">
            <div className="sticky top-6">
              <FilterPanel />
            </div>
          </aside>

          <div>
            {isLoading ? (
              <p className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">Loading campaigns...</p>
            ) : loadError ? (
              <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-10 text-center text-sm text-rose-700">
                <p>Unable to load campaigns. Check your connection and try again.</p>
                <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="mt-4 rounded-lg bg-white px-4 py-2 font-semibold text-rose-700 shadow-sm">Retry</button>
              </div>
            ) : paginatedCampaigns.length > 0 ? (
              <>
                <div className="grid gap-6 md:grid-cols-2">
                  {paginatedCampaigns.map(c => <CampaignCard key={c.id} campaign={c} />)}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="mt-10 flex items-center justify-center gap-2">
                    <button
                      disabled={urlPage === 1}
                      onClick={() => updateFilters({ page: urlPage - 1 })}
                      className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" /> Previous
                    </button>
                    {Array.from({ length: totalPages }).map((_, i) => (
                      <button
                        key={i}
                        onClick={() => updateFilters({ page: i + 1 })}
                        className={`h-10 w-10 rounded-xl text-sm font-semibold transition-colors ${urlPage === i + 1 ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}
                      >
                        {i + 1}
                      </button>
                    ))}
                    <button
                      disabled={urlPage === totalPages}
                      onClick={() => updateFilters({ page: urlPage + 1 })}
                      className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      Next <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-10 text-center">
                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-50">
                  <Megaphone className="h-8 w-8 text-indigo-500" />
                </div>
                <h3 className="font-display text-xl font-bold text-slate-900">No Campaigns Found</h3>
                <p className="mt-2 max-w-sm text-sm text-slate-600">
                  {hasActiveFilters ? 'Try adjusting your filters.' : 'No campaigns are currently available.'}
                </p>
                {hasActiveFilters && (
                  <button
                    onClick={() => setSearchParams(new URLSearchParams())}
                    className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {isFilterDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setIsFilterDrawerOpen(false)} />
          <div className="absolute bottom-0 left-0 right-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-white p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">Filters</h2>
              <button onClick={() => setIsFilterDrawerOpen(false)}><X className="h-6 w-6 text-slate-500" /></button>
            </div>
            <FilterPanel />
            <div className="mt-6">
              <button onClick={() => setIsFilterDrawerOpen(false)} className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700">
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function CampaignDetailsPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [isRedirectDialogOpen, setIsRedirectDialogOpen] = useState(false);
  const [campaign, setCampaign] = useState<RecruitmentCampaign | null>(null);
  const [company, setCompany] = useState<Pick<
    Company,
    'id' | 'slug' | 'name' | 'logo' | 'industry' | 'website' | 'description' | 'isVerified'
  > | null>(null);
  const [relatedCampaigns, setRelatedCampaigns] = useState<RecruitmentCampaign[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setCampaign(null);
    setCompany(null);
    setRelatedCampaigns([]);
    setLoadError(false);
    apiClient.get<{
      item: RecruitmentCampaign;
      company: Pick<
        Company,
        'id' | 'slug' | 'name' | 'logo' | 'industry' | 'website' | 'description' | 'isVerified'
      >;
      relatedItems: RecruitmentCampaign[];
    }>(`/campaigns/${encodeURIComponent(slug ?? '')}`)
      .then(({ data }) => {
        if (!active) return;
        setCampaign(data.item);
        setCompany(data.company);
        setRelatedCampaigns(data.relatedItems);
        apiClient.post('/events/views', {
          entityType: 'campaign',
          entityId: data.item.id,
        }).catch((error: unknown) => {
          console.error('Unable to record campaign view.', error);
        });
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (!isAxiosError(error) || error.response?.status !== 404) {
          console.error('Unable to load public campaign details.', error);
          setLoadError(true);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, reloadKey]);

  useEffect(() => {
    if (isLoading) return;
    if (campaign) {
      document.title = `${campaign.title} | Digital Ads`;
      updateMetaTags({
        title: campaign.title,
        description: campaign.description,
        image: campaign.bannerImage || campaign.companyLogo,
        url: window.location.href,
        type: 'article',
      });
    } else {
      document.title = 'Campaign Not Found | Digital Ads';
    }
    return () => {
      document.title = 'Digital Ads — Job Discovery Portal';
      cleanupMetaTags();
    };
  }, [campaign, isLoading]);

  const isActive = campaign ? (new Date(campaign.startDate) <= new Date() && new Date(campaign.endDate) >= new Date()) : false;
  const isUpcoming = campaign ? new Date(campaign.startDate) > new Date() : false;
  const isCompleted = campaign ? new Date(campaign.endDate) < new Date() : false;
  const hasValidUrl = isValidExternalUrl(campaign?.officialApplicationUrl);
  const campaignUrl = window.location.href;

  if (isLoading) {
    return <div className="flex min-h-[60vh] items-center justify-center text-sm text-slate-600">Loading campaign...</div>;
  }

  if (loadError) {
    return (
      <div role="alert" className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Unable to Load Campaign</h1>
        <p className="mt-3 text-sm text-slate-600">The campaign could not be loaded. Check your connection and try again.</p>
        <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="mt-6 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white">Retry</button>
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-white px-4 text-center">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-indigo-100">
          <Megaphone className="h-9 w-9 text-indigo-600" />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Campaign Not Found</h1>
        <p className="mt-3 max-w-md text-sm text-slate-600">This recruitment campaign doesn't exist or has been removed.</p>
        <Link to={ROUTES.CAMPAIGNS} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-bold text-white shadow-lg">
          <ArrowLeft className="h-4 w-4" /> Browse All Campaigns
        </Link>
      </div>
    );
  }

  if (campaign.status === 'draft' || campaign.status === 'archived') {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-white px-4 text-center">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-indigo-100">
          <Megaphone className="h-9 w-9 text-indigo-600" />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Campaign Not Available</h1>
        <p className="mt-3 max-w-md text-sm text-slate-600">This recruitment campaign is currently unavailable.</p>
        <Link to={ROUTES.CAMPAIGNS} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-bold text-white shadow-lg">
          <ArrowLeft className="h-4 w-4" /> Browse All Campaigns
        </Link>
      </div>
    );
  }

  const handleConfirmRedirect = () => {
    setIsRedirectDialogOpen(false);
    const recorded = recordExternalClick({ entityType: 'campaign', entityId: campaign.id, targetUrl: campaign.officialApplicationUrl! }, true);
    if (!recorded) return;
    window.open(campaign.officialApplicationUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30">
      <ExternalRedirectDialog
        isOpen={isRedirectDialogOpen}
        companyName={campaign.companyName}
        targetUrl={campaign.officialApplicationUrl || ''}
        onConfirm={handleConfirmRedirect}
        onCancel={() => setIsRedirectDialogOpen(false)}
      />

      {/* Banner */}
      <div className="relative overflow-hidden">
        {campaign.bannerImage ? (
          <div className="relative h-56 sm:h-72">
            <img src={campaign.bannerImage} alt={campaign.title} className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/40 to-transparent" />
          </div>
        ) : (
          <div className="h-56 bg-gradient-to-br from-blue-700 via-indigo-700 to-violet-700" />
        )}

        <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-10">
          <div className="mx-auto max-w-7xl">
            <nav className="mb-3 flex items-center gap-2 text-sm text-white/70">
              <Link to={ROUTES.HOME} className="hover:text-white">Home</Link>
              <span>/</span>
              <Link to={ROUTES.CAMPAIGNS} className="hover:text-white">Campaigns</Link>
              <span>/</span>
              <span className="text-white font-medium truncate max-w-xs">{campaign.title}</span>
            </nav>
            <div className="flex items-start gap-4">
              <div className="relative shrink-0">
                <div className="absolute -inset-1 rounded-2xl bg-white/20 blur-sm" />
                <img src={campaign.companyLogo} alt={campaign.companyName} className="relative h-14 w-14 rounded-2xl border-2 border-white/30 bg-white shadow-lg" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  {campaign.isFeatured && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-yellow-400/20 border border-yellow-300/50 px-2 py-0.5 text-xs font-bold text-yellow-200">
                      <Star className="h-3 w-3" /> Featured
                    </span>
                  )}
                  {isActive && <span className="inline-flex items-center rounded-full bg-green-400/20 border border-green-300/50 px-2 py-0.5 text-xs font-bold text-green-200">Active</span>}
                  {isUpcoming && <span className="inline-flex items-center rounded-full bg-blue-400/20 border border-blue-300/50 px-2 py-0.5 text-xs font-bold text-blue-200">Upcoming</span>}
                  {isCompleted && <span className="inline-flex items-center gap-1 rounded-full bg-red-400/20 border border-red-300/50 px-2 py-0.5 text-xs font-bold text-red-200"><AlertTriangle className="h-3 w-3" /> Completed</span>}
                </div>
                <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">{campaign.title}</h1>
                <p className="mt-1 font-medium text-white/80">{campaign.companyName}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Meta */}
      <div className="bg-white border-b border-slate-100 shadow-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4 text-sm text-slate-600">
            <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-indigo-600" />{campaign.locations.join(', ')}</span>
            <span className="flex items-center gap-1.5"><Briefcase className="h-4 w-4 text-indigo-600" />{campaign.recruitmentMode}</span>
            <span className="flex items-center gap-1.5"><Users className="h-4 w-4 text-indigo-600" />{campaign.experienceRange}</span>
            {campaign.numberOfOpenings && <span className="flex items-center gap-1.5"><Award className="h-4 w-4 text-indigo-600" />{campaign.numberOfOpenings} Openings</span>}
            <span className="flex items-center gap-1.5"><Calendar className="h-4 w-4 text-indigo-600" />{campaign.startDate} → {campaign.endDate}</span>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <button onClick={() => navigate(-1)} className="mb-8 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 shadow-sm hover:border-indigo-300 hover:text-indigo-600 transition-all">
          <ArrowLeft className="h-4 w-4" /> Back to Campaigns
        </button>

        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          {/* Left column */}
          <div className="space-y-8 min-w-0">
            {/* Completed banner */}
            {isCompleted && (
              <div className="flex items-start gap-4 rounded-2xl border border-red-200 bg-red-50 p-5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <h3 className="font-bold text-red-900">Campaign Completed</h3>
                  <p className="mt-1 text-sm text-red-700">This campaign ended on <strong>{campaign.endDate}</strong>. Browse active campaigns for open opportunities.</p>
                  <Link to={ROUTES.CAMPAIGNS} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-red-700 underline underline-offset-2">
                    Browse Active Campaigns <ArrowLeft className="h-3.5 w-3.5 rotate-180" />
                  </Link>
                </div>
              </div>
            )}

            {/* About */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 p-6 pb-5">
                <h2 className="font-display text-xl font-bold text-slate-900">About the Campaign</h2>
                <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500" />
              </div>
              <div className="p-6 pt-5">
                <p className="text-sm leading-7 text-slate-600">{campaign.fullDescription || campaign.description}</p>
              </div>
            </section>

            {/* Job Roles */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 p-6 pb-5">
                <h2 className="font-display text-xl font-bold text-slate-900">Available Job Roles</h2>
                <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-violet-500 to-pink-500" />
              </div>
              <div className="p-6 pt-5">
                <div className="grid gap-2 sm:grid-cols-2">
                  {campaign.jobRoles.map((role, i) => (
                    <div key={i} className="flex items-center gap-2.5 rounded-xl bg-indigo-50 border border-indigo-100 px-4 py-3 text-sm font-semibold text-indigo-800">
                      <Briefcase className="h-4 w-4 text-indigo-500 shrink-0" />
                      {role}
                    </div>
                  ))}
                </div>
                {campaign.numberOfOpenings && (
                  <p className="mt-4 text-sm font-medium text-slate-700">
                    Total Openings: <span className="font-bold text-indigo-700">{campaign.numberOfOpenings} positions</span>
                  </p>
                )}
              </div>
            </section>

            {/* Eligibility */}
            {campaign.eligibilityCriteria && campaign.eligibilityCriteria.length > 0 && (
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-6 pb-5">
                  <h2 className="font-display text-xl font-bold text-slate-900">Eligibility Criteria</h2>
                  <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-pink-500 to-orange-500" />
                </div>
                <ul className="p-6 pt-5 space-y-3">
                  {campaign.eligibilityCriteria.map((item, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-slate-600">
                      <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Required Skills */}
            {campaign.requiredSkills && campaign.requiredSkills.length > 0 && (
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-6 pb-5">
                  <h2 className="font-display text-xl font-bold text-slate-900">Required Skills</h2>
                  <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-orange-500 to-amber-500" />
                </div>
                <div className="p-6 pt-5">
                  <div className="flex flex-wrap gap-2.5">
                    {campaign.requiredSkills.map(skill => (
                      <span key={skill} className="inline-flex items-center rounded-xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-violet-50 px-3.5 py-1.5 text-sm font-semibold text-indigo-700 hover:border-indigo-400 transition-all">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* Recruitment Process */}
            {campaign.recruitmentProcess && (
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-6 pb-5">
                  <h2 className="font-display text-xl font-bold text-slate-900">Recruitment Process</h2>
                  <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-cyan-500 to-blue-500" />
                </div>
                <div className="p-6 pt-5">
                  <p className="text-sm leading-7 text-slate-600">{campaign.recruitmentProcess}</p>
                </div>
              </section>
            )}

            {/* Company Info */}
            {company && (
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="h-1 w-full bg-gradient-to-r from-emerald-400 via-teal-500 to-cyan-500" />
                <div className="border-b border-slate-100 p-6 pb-5">
                  <h2 className="font-display text-xl font-bold text-slate-900">About the Company</h2>
                  <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500" />
                </div>
                <div className="p-6 pt-5">
                  <div className="flex items-start gap-4">
                    <img src={company.logo} alt={company.name} className="h-14 w-14 rounded-xl border border-slate-100 shadow-sm shrink-0" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-lg font-bold text-slate-900">{company.name}</h3>
                        {company.isVerified && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-700">
                            <CheckCircle className="h-3 w-3" /> Verified
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-500">{company.industry}</p>
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-7 text-slate-600">{company.description}</p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link to={`/companies/${company.slug}`} className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-100">
                      <Building2 className="h-4 w-4" /> Company Profile
                    </Link>
                    {company.website && (
                      <a href={company.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                        <Globe className="h-4 w-4" /> Website <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* Mobile Apply */}
            <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-violet-50 p-5 lg:hidden">
              <h3 className="font-display text-lg font-bold text-slate-900">Apply or Register</h3>
              <p className="mt-1.5 text-sm text-slate-600">You'll be redirected to {campaign.companyName}'s official website.</p>
              <div className="mt-4">
                {isCompleted ? (
                  <div className="flex items-center justify-center gap-2 rounded-xl bg-slate-200 px-5 py-3.5 text-sm font-bold text-slate-500">
                    <AlertTriangle className="h-4 w-4" /> Campaign Ended
                  </div>
                ) : !hasValidUrl ? (
                  <div className="flex items-center justify-center gap-2 rounded-xl bg-slate-200 px-5 py-3.5 text-sm font-bold text-slate-500">
                    Application Link Unavailable
                  </div>
                ) : (
                  <button
                    onClick={() => setIsRedirectDialogOpen(true)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 hover:from-indigo-700 hover:to-violet-700 active:scale-95"
                  >
                    Apply / Register Now <ExternalLink className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right column */}
          <div className="hidden lg:block">
            <div className="sticky top-6 space-y-6">
              {/* Apply Card */}
              <div className="overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-lg">
                <div className="bg-gradient-to-br from-blue-700 via-indigo-700 to-violet-700 p-5 text-white">
                  <h3 className="font-display text-lg font-bold">Apply or Register</h3>
                  <p className="mt-1 text-sm text-indigo-200">via {campaign.companyName}'s official portal</p>
                </div>
                <div className="p-5">
                  {isCompleted ? (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center">
                      <AlertTriangle className="mx-auto mb-2 h-8 w-8 text-red-500" />
                      <p className="font-semibold text-red-900">Campaign Ended</p>
                      <p className="mt-1 text-xs text-red-700">This campaign closed on {campaign.endDate}</p>
                    </div>
                  ) : !hasValidUrl ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-center">
                      <AlertTriangle className="mx-auto mb-2 h-8 w-8 text-amber-500" />
                      <p className="font-semibold text-amber-900">Link Unavailable</p>
                    </div>
                  ) : (
                    <button
                      onClick={() => setIsRedirectDialogOpen(true)}
                      className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-4 text-base font-bold text-white shadow-lg shadow-indigo-500/30 hover:from-indigo-700 hover:to-violet-700 active:scale-[0.98]"
                    >
                      {isUpcoming ? 'Register Now' : 'Apply Now'}
                      <ExternalLink className="h-5 w-5" />
                    </button>
                  )}
                  <div className="mt-4">
                    <ShareJobButton jobTitle={campaign.title} jobUrl={campaignUrl} className="w-full justify-center" />
                  </div>
                  <p className="mt-4 text-center text-xs text-slate-500">You will be redirected to the official website.</p>
                </div>
              </div>

              {/* Campaign Details Card */}
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-5 pb-4">
                  <h3 className="font-display text-base font-bold text-slate-900">Campaign Details</h3>
                </div>
                <div className="divide-y divide-slate-50 p-2">
                  {[
                    { icon: <Calendar className="h-4 w-4 text-indigo-600" />, label: 'Start Date', value: campaign.startDate, color: 'text-indigo-700' },
                    { icon: <Calendar className="h-4 w-4 text-pink-600" />, label: 'End Date', value: campaign.endDate, color: isCompleted ? 'text-red-600 font-bold' : 'text-pink-700' },
                    { icon: <Briefcase className="h-4 w-4 text-violet-600" />, label: 'Mode', value: campaign.recruitmentMode, color: 'text-violet-700' },
                    { icon: <MapPin className="h-4 w-4 text-blue-600" />, label: 'Locations', value: campaign.locations.join(', '), color: 'text-blue-700' },
                    { icon: <Users className="h-4 w-4 text-teal-600" />, label: 'Experience', value: campaign.experienceRange, color: 'text-teal-700' },
                    ...(campaign.numberOfOpenings ? [{ icon: <Award className="h-4 w-4 text-amber-600" />, label: 'Openings', value: `${campaign.numberOfOpenings} positions`, color: 'text-amber-700' }] : []),
                  ].map(({ icon, label, value, color }) => (
                    <div key={label} className="flex items-center gap-3 rounded-xl px-3 py-3">
                      <span className="shrink-0">{icon}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-slate-500">{label}</p>
                        <p className={`text-sm font-semibold ${color} truncate`}>{value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Related Campaigns */}
        {relatedCampaigns.length > 0 && (
          <div className="mt-16">
            <h2 className="font-display text-2xl font-bold text-slate-900 mb-2">Related Campaigns</h2>
            <p className="text-sm text-slate-600 mb-6">Other campaigns you might be interested in</p>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {relatedCampaigns.map(c => <CampaignCard key={c.id} campaign={c} />)}
            </div>
          </div>
        )}
      </div>

      {/* Mobile Sticky Bar */}
      {!isCompleted && hasValidUrl && (
        <div className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden shadow-2xl">
          <button
            onClick={() => setIsRedirectDialogOpen(true)}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-4 text-base font-bold text-white shadow-lg shadow-indigo-500/25 active:scale-[0.98]"
          >
            {isUpcoming ? 'Register Now' : 'Apply Now'} — {campaign.companyName}
            <ExternalLink className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
}

function PlacementAdvertisementCard({ advertisement }: { advertisement: PromotionalAd }) {
  const [imageUnavailable, setImageUnavailable] = useState(false);
  const onView = () => handleExternalApplicationRedirect({
    entityType: 'promo-ad',
    entityId: advertisement.id,
    targetUrl: advertisement.targetUrl,
    employerName: advertisement.advertiserName,
    persistClickEvent: true,
  });

  return (
    <article className="overflow-hidden rounded-2xl border border-orange-200 bg-white shadow-sm">
      <div className="relative flex min-h-44 items-end overflow-hidden bg-gradient-to-br from-indigo-950 via-indigo-800 to-violet-700 p-5">
        {!imageUnavailable && (
          <img
            src={advertisement.imageUrl}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            onError={() => setImageUnavailable(true)}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-indigo-950/45 to-transparent" />
        <div className="relative">
          <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold text-white">Sponsored</span>
          <h3 className="mt-3 font-display text-lg font-bold text-white">{advertisement.title}</h3>
          {advertisement.subtitle && <p className="mt-1 text-sm text-indigo-100">{advertisement.subtitle}</p>}
          <p className="mt-2 text-xs text-indigo-200">By {advertisement.advertiserName}</p>
        </div>
      </div>
      <div className="p-4">
        <Button type="button" onClick={onView} className="w-full bg-orange-600 text-white hover:bg-orange-700">
          Visit Advertiser <ExternalLink className="h-4 w-4" />
        </Button>
      </div>
    </article>
  );
}

export function AdvertisementsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [advertisements, setAdvertisements] = useState<PromotionalAdvertisement[]>([]);
  const [placementAdvertisements, setPlacementAdvertisements] = useState<PromotionalAd[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const ITEMS_PER_PAGE = 8;

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(false);
    Promise.allSettled([
      apiClient.get<{ items: PromotionalAdvertisement[] }>('/advertisements'),
      apiClient.get<{ items: PromotionalAd[] }>('/advertisements/promotional-ads'),
    ]).then(([promotionsResult, placementsResult]) => {
      if (!active) return;
      if (promotionsResult.status === 'fulfilled') {
        setAdvertisements(promotionsResult.value.data.items);
      } else {
        console.error('Unable to load public advertisements.', promotionsResult.reason);
        setAdvertisements([]);
      }
      if (placementsResult.status === 'fulfilled') {
        setPlacementAdvertisements(placementsResult.value.data.items);
      } else {
        console.error('Unable to load public placement advertisements.', placementsResult.reason);
        setPlacementAdvertisements([]);
      }
      setLoadError(
        promotionsResult.status === 'rejected' && placementsResult.status === 'rejected',
      );
    }).finally(() => {
      if (active) setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const urlSearch = searchParams.get('q') || '';
  const urlCategories = searchParams.get('categories')?.split(',').filter(Boolean) || [];
  const urlSort = searchParams.get('sort') || 'featured';
  const urlPage = parseInt(searchParams.get('page') || '1', 10);

  const updateFilters = useCallback((updates: Record<string, string | string[] | boolean | number>) => {
    const newParams = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        if (value.length > 0) newParams.set(key, value.join(','));
        else newParams.delete(key);
      } else if (value === '' || value === false || value === 0) {
        newParams.delete(key);
      } else {
        newParams.set(key, String(value));
      }
    });
    setSearchParams(newParams);
  }, [searchParams, setSearchParams]);

  const filteredAds = useMemo(() => {
    let results = [...advertisements];

    if (urlSearch.trim()) {
      const q = urlSearch.toLowerCase();
      results = results.filter(a =>
        a.title.toLowerCase().includes(q) ||
        a.organizationName.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
      );
    }

    if (urlCategories.length > 0) {
      results = results.filter(a => urlCategories.includes(a.category));
    }

    return results;
  }, [advertisements, urlSearch, urlCategories]);

  const sortedAds = useMemo(() => {
    const copy = [...filteredAds];
    if (urlSort === 'featured') {
      copy.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0));
    } else if (urlSort === 'latest') {
      copy.sort((a, b) => new Date(b.postedDate).getTime() - new Date(a.postedDate).getTime());
    } else if (urlSort === 'expiring') {
      copy.sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime());
    }
    return copy;
  }, [filteredAds, urlSort]);

  const totalPages = Math.ceil(sortedAds.length / ITEMS_PER_PAGE);
  const paginatedAds = sortedAds.slice((urlPage - 1) * ITEMS_PER_PAGE, urlPage * ITEMS_PER_PAGE);

  const allCategories = useMemo(() => [...new Set(advertisements.map(a => a.category))].sort(), [advertisements]);

  // Group by category for display
  const groupedByCategory = useMemo(() => {
    const groups: Record<string, typeof sortedAds> = {};
    sortedAds.forEach(ad => {
      if (!groups[ad.category]) groups[ad.category] = [];
      groups[ad.category].push(ad);
    });
    return groups;
  }, [sortedAds]);

  const hasActiveFilters = !!(urlSearch || urlCategories.length);
  const featuredAds = sortedAds.filter(a => a.isFeatured).slice(0, 3);
  const filteredPlacementAdvertisements = placementAdvertisements.filter((ad) => {
    if (!urlSearch.trim()) return true;
    const query = urlSearch.toLowerCase();
    return [ad.title, ad.subtitle, ad.advertiserName].some((value) => value.toLowerCase().includes(query));
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-orange-50/30">
      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-orange-600 via-amber-600 to-yellow-500 py-14">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCI+PHBhdGggZD0iTTM2IDM0YzAtMiAyLTQgNC00czQgMSA0IDMtMiA0LTQgNC00LTItNC00eiIvPjwvZz48L2c+PC9zdmc+')] opacity-40" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav className="mb-4 flex items-center gap-2 text-sm text-orange-200">
            <Link to={ROUTES.HOME} className="hover:text-white">Home</Link>
            <span>/</span>
            <span className="text-white font-medium">Advertisements</span>
          </nav>
          <div className="flex items-center gap-4 mb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
              <Tag className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">Promotional Advertisements</h1>
              <p className="mt-1 text-orange-100">Career services, training programs, job fairs, and industry events</p>
            </div>
          </div>

          {/* Search */}
          <div className="relative max-w-2xl">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={urlSearch}
              onChange={e => updateFilters({ q: e.target.value, page: 1 })}
              placeholder="Search programs, events, services..."
              className="w-full rounded-xl bg-white py-3.5 pl-12 pr-4 text-sm shadow-lg focus:outline-none focus:ring-2 focus:ring-orange-300"
            />
          </div>
        </div>
      </div>

      {/* Featured Ads Carousel */}
      {featuredAds.length > 0 && !hasActiveFilters && (
        <div className="bg-white border-b border-slate-100">
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-2xl font-bold text-slate-900">Featured Opportunities</h2>
              <span className="text-sm font-medium text-orange-600">{featuredAds.length} featured</span>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {featuredAds.map(ad => (
                <Link key={ad.id} to={`/advertisements/${ad.slug}`} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all">
                  <div className="relative h-40 overflow-hidden">
                    <img src={ad.thumbnailImage || ad.bannerImage} alt={ad.title} className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <div className="absolute bottom-3 left-3 right-3">
                      <p className="text-xs font-bold text-yellow-300 mb-0.5">Featured</p>
                      <h3 className="text-sm font-bold text-white line-clamp-1">{ad.title}</h3>
                    </div>
                  </div>
                  <div className="p-4">
                    <p className="text-xs font-semibold text-orange-600">{ad.category}</p>
                    <p className="mt-1 text-xs text-slate-500 line-clamp-2">{ad.description}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Toolbar */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              {hasActiveFilters ? 'Search Results' : 'All Advertisements'}
            </h2>
            <p className="mt-1 text-sm text-slate-600">{sortedAds.length + filteredPlacementAdvertisements.length} available</p>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={urlSort}
              onChange={e => updateFilters({ sort: e.target.value, page: 1 })}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100"
            >
              <option value="featured">Featured First</option>
              <option value="latest">Latest First</option>
              <option value="expiring">Expiring Soon</option>
            </select>
          </div>
        </div>

        {/* Category filter pills */}
        <div className="mb-6 flex flex-wrap gap-2">
          <button
            onClick={() => updateFilters({ categories: [] })}
            className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${urlCategories.length === 0 ? 'bg-orange-600 border-orange-600 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-orange-300 hover:text-orange-700'}`}
          >
            All
          </button>
          {allCategories.map(cat => (
            <button
              key={cat}
              onClick={() => updateFilters({ categories: urlCategories.includes(cat) ? urlCategories.filter(c => c !== cat) : [...urlCategories, cat] })}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${urlCategories.includes(cat) ? 'bg-orange-600 border-orange-600 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-orange-300 hover:text-orange-700'}`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Grid or Grouped */}
        {isLoading ? (
          <p className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">Loading advertisements...</p>
        ) : loadError ? (
          <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-10 text-center text-sm text-rose-700">
            <p>Unable to load advertisements. Check your connection and try again.</p>
            <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="mt-4 rounded-lg bg-white px-4 py-2 font-semibold text-rose-700 shadow-sm">Retry</button>
          </div>
        ) : paginatedAds.length > 0 || filteredPlacementAdvertisements.length > 0 ? (
          <>
            {filteredPlacementAdvertisements.length > 0 && (
              <section className="mb-10" aria-label="Sponsored advertisements">
                <h3 className="mb-5 font-display text-lg font-bold text-slate-900">Sponsored Advertisements</h3>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredPlacementAdvertisements.map((ad) => (
                    <PlacementAdvertisementCard key={ad.id} advertisement={ad} />
                  ))}
                </div>
              </section>
            )}
            {/* Grouped by category view when no search */}
            {paginatedAds.length > 0 && !hasActiveFilters && urlSort === 'featured' ? (
              <div className="space-y-12">
                {Object.entries(groupedByCategory).map(([category, ads]) => (
                  <div key={category}>
                    <div className="flex items-center gap-3 mb-5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-100">
                        <Tag className="h-4 w-4 text-orange-600" />
                      </div>
                      <h3 className="font-display text-lg font-bold text-slate-900">{category}</h3>
                      <span className="text-sm text-slate-500">({ads.length})</span>
                    </div>
                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                      {ads.slice(0, 4).map(ad => <AdvertisementCard key={ad.id} advertisement={ad} />)}
                    </div>
                  </div>
                ))}
              </div>
            ) : paginatedAds.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {paginatedAds.map(ad => <AdvertisementCard key={ad.id} advertisement={ad} />)}
              </div>
            ) : null}

            {/* Pagination (only in flat view) */}
            {hasActiveFilters && totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-2">
                <button disabled={urlPage === 1} onClick={() => updateFilters({ page: urlPage - 1 })} className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40">
                  <ChevronLeft className="h-4 w-4" /> Previous
                </button>
                {Array.from({ length: totalPages }).map((_, i) => (
                  <button key={i} onClick={() => updateFilters({ page: i + 1 })} className={`h-10 w-10 rounded-xl text-sm font-semibold ${urlPage === i + 1 ? 'bg-orange-600 text-white shadow-lg' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}>
                    {i + 1}
                  </button>
                ))}
                <button disabled={urlPage === totalPages} onClick={() => updateFilters({ page: urlPage + 1 })} className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40">
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-orange-50">
              <Tag className="h-8 w-8 text-orange-500" />
            </div>
            <h3 className="font-display text-xl font-bold text-slate-900">No Advertisements Found</h3>
            <p className="mt-2 max-w-sm text-sm text-slate-600">
              {hasActiveFilters ? 'Try adjusting your search or filters.' : 'No advertisements are currently available.'}
            </p>
            {hasActiveFilters && (
              <button onClick={() => setSearchParams(new URLSearchParams())} className="mt-5 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-700">
                Clear Filters
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function AdvertisementDetailsPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [isRedirectDialogOpen, setIsRedirectDialogOpen] = useState(false);
  const [ad, setAd] = useState<PromotionalAdvertisement | null>(null);
  const [relatedAds, setRelatedAds] = useState<PromotionalAdvertisement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setAd(null);
    setRelatedAds([]);
    setLoadError(false);
    apiClient.get<{
      item: PromotionalAdvertisement;
      relatedItems: PromotionalAdvertisement[];
    }>(`/advertisements/${encodeURIComponent(slug ?? '')}`)
      .then(({ data }) => {
        if (!active) return;
        setAd(data.item);
        setRelatedAds(data.relatedItems);
        apiClient.post('/events/views', {
          entityType: 'advertisement',
          entityId: data.item.id,
        }).catch((error: unknown) => {
          console.error('Unable to record advertisement view.', error);
        });
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (!isAxiosError(error) || error.response?.status !== 404) {
          console.error('Unable to load public advertisement details.', error);
          setLoadError(true);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, reloadKey]);

  useEffect(() => {
    if (isLoading) return;
    if (ad) {
      document.title = `${ad.title} | Digital Ads`;
      updateMetaTags({
        title: ad.title,
        description: ad.description,
        image: ad.bannerImage,
        url: window.location.href,
        type: 'article',
      });
    } else {
      document.title = 'Advertisement Not Found | Digital Ads';
    }
    return () => {
      document.title = 'Digital Ads — Job Discovery Portal';
      cleanupMetaTags();
    };
  }, [ad, isLoading]);

  const isActive = ad ? new Date(ad.expiryDate) >= new Date() : false;
  const hasValidUrl = isValidExternalUrl(ad?.externalUrl);
  const adUrl = window.location.href;

  if (isLoading) {
    return <div className="flex min-h-[60vh] items-center justify-center text-sm text-slate-600">Loading advertisement...</div>;
  }

  if (loadError) {
    return (
      <div role="alert" className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Unable to Load Advertisement</h1>
        <p className="mt-3 text-sm text-slate-600">The advertisement could not be loaded. Check your connection and try again.</p>
        <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="mt-6 rounded-xl bg-orange-600 px-5 py-3 text-sm font-bold text-white">Retry</button>
      </div>
    );
  }

  if (!ad) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-white px-4 text-center">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-orange-100">
          <Tag className="h-9 w-9 text-orange-600" />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Advertisement Not Found</h1>
        <p className="mt-3 max-w-md text-sm text-slate-600">This advertisement doesn't exist or has been removed.</p>
        <Link to={ROUTES.ADVERTISEMENTS} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 px-6 py-3 text-sm font-bold text-white shadow-lg">
          <ArrowLeft className="h-4 w-4" /> Browse Advertisements
        </Link>
      </div>
    );
  }

  if (ad.status === 'draft' || ad.status === 'archived') {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-white px-4 text-center">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-orange-100">
          <Tag className="h-9 w-9 text-orange-600" />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Advertisement Not Available</h1>
        <p className="mt-3 max-w-md text-sm text-slate-600">This advertisement is currently unavailable.</p>
        <Link to={ROUTES.ADVERTISEMENTS} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 px-6 py-3 text-sm font-bold text-white shadow-lg">
          <ArrowLeft className="h-4 w-4" /> Browse Advertisements
        </Link>
      </div>
    );
  }

  const handleConfirmRedirect = () => {
    setIsRedirectDialogOpen(false);
    const recorded = recordExternalClick({ entityType: 'advertisement', entityId: ad.id, targetUrl: ad.externalUrl! }, true);
    if (!recorded) return;
    window.open(ad.externalUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-orange-50/30">
      <ExternalRedirectDialog
        isOpen={isRedirectDialogOpen}
        companyName={ad.organizationName}
        targetUrl={ad.externalUrl || ''}
        onConfirm={handleConfirmRedirect}
        onCancel={() => setIsRedirectDialogOpen(false)}
      />

      {/* Banner */}
      <div className="relative overflow-hidden">
        <div className="relative h-56 sm:h-72">
          <img src={ad.bannerImage} alt={ad.title} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/40 to-transparent" />
        </div>
        <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-10">
          <div className="mx-auto max-w-7xl">
            <nav className="mb-3 flex items-center gap-2 text-sm text-white/70">
              <Link to={ROUTES.HOME} className="hover:text-white">Home</Link>
              <span>/</span>
              <Link to={ROUTES.ADVERTISEMENTS} className="hover:text-white">Advertisements</Link>
              <span>/</span>
              <span className="text-white font-medium truncate max-w-xs">{ad.title}</span>
            </nav>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/80 px-2.5 py-0.5 text-xs font-bold text-white">
                <Tag className="h-3 w-3" /> {ad.category}
              </span>
              {ad.isFeatured && (
                <span className="inline-flex items-center gap-1 rounded-full bg-yellow-400/90 px-2.5 py-0.5 text-xs font-bold text-yellow-900">
                  <Star className="h-3 w-3" /> Featured
                </span>
              )}
              {!isActive && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-500/80 px-2.5 py-0.5 text-xs font-bold text-white">
                  <AlertTriangle className="h-3 w-3" /> Expired
                </span>
              )}
            </div>
            <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">{ad.title}</h1>
            <p className="mt-1 font-medium text-orange-200">{ad.organizationName}</p>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <button onClick={() => navigate(-1)} className="mb-8 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 shadow-sm hover:border-orange-300 hover:text-orange-600 transition-all">
          <ArrowLeft className="h-4 w-4" /> Back to Advertisements
        </button>

        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          {/* Left column */}
          <div className="space-y-8 min-w-0">
            {/* Expired Banner */}
            {!isActive && (
              <div className="flex items-start gap-4 rounded-2xl border border-red-200 bg-red-50 p-5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <h3 className="font-bold text-red-900">Advertisement Expired</h3>
                  <p className="mt-1 text-sm text-red-700">This advertisement expired on {ad.expiryDate}. Browse current advertisements for active opportunities.</p>
                  <Link to={ROUTES.ADVERTISEMENTS} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-red-700 underline underline-offset-2">
                    Browse Active Advertisements <ArrowLeft className="h-3.5 w-3.5 rotate-180" />
                  </Link>
                </div>
              </div>
            )}

            {/* Full Description */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 p-6 pb-5">
                <h2 className="font-display text-xl font-bold text-slate-900">About this Advertisement</h2>
                <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-orange-600">{ad.category}</p>
                <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-orange-500 to-amber-500" />
              </div>
              <div className="p-6 pt-5">
                <p className="text-sm leading-7 text-slate-600">{ad.fullDescription || ad.description}</p>
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <p className="text-xs text-amber-700 font-medium">
                    ⚠️ This is a demonstration listing. All details are for illustrative purposes only. Please verify all information on the official website before proceeding.
                  </p>
                </div>
              </div>
            </section>

            {/* Benefits */}
            {ad.benefits && ad.benefits.length > 0 && (
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-6 pb-5">
                  <h2 className="font-display text-xl font-bold text-slate-900">Key Benefits</h2>
                  <div className="mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-amber-500 to-orange-500" />
                </div>
                <ul className="p-6 pt-5 space-y-3">
                  {ad.benefits.map((benefit, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-slate-600">
                      <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
                      {benefit}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Mobile CTA */}
            <div className="rounded-2xl border border-orange-200 bg-gradient-to-br from-orange-50 to-amber-50 p-5 lg:hidden">
              <h3 className="font-display text-lg font-bold text-slate-900">Get More Information</h3>
              <p className="mt-1.5 text-sm text-slate-600">Visit {ad.organizationName}'s official website for details.</p>
              <div className="mt-4">
                {!isActive ? (
                  <div className="flex items-center justify-center gap-2 rounded-xl bg-slate-200 px-5 py-3.5 text-sm font-bold text-slate-500">
                    <AlertTriangle className="h-4 w-4" /> Advertisement Expired
                  </div>
                ) : !hasValidUrl ? (
                  <div className="flex items-center justify-center gap-2 rounded-xl bg-slate-200 px-5 py-3.5 text-sm font-bold text-slate-500">
                    Link Unavailable
                  </div>
                ) : (
                  <button
                    onClick={() => setIsRedirectDialogOpen(true)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg hover:from-orange-700 hover:to-amber-700 active:scale-95"
                  >
                    Visit Official Website <ExternalLink className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right column */}
          <div className="hidden lg:block">
            <div className="sticky top-6 space-y-6">
              {/* CTA Card */}
              <div className="overflow-hidden rounded-2xl border border-orange-200 bg-white shadow-lg">
                <div className="bg-gradient-to-br from-orange-600 via-amber-600 to-yellow-500 p-5 text-white">
                  <h3 className="font-display text-lg font-bold">Get More Information</h3>
                  <p className="mt-1 text-sm text-orange-100">from {ad.organizationName}</p>
                </div>
                <div className="p-5">
                  {!isActive ? (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center">
                      <AlertTriangle className="mx-auto mb-2 h-8 w-8 text-red-500" />
                      <p className="font-semibold text-red-900">Advertisement Expired</p>
                      <p className="mt-1 text-xs text-red-700">Expired on {ad.expiryDate}</p>
                    </div>
                  ) : !hasValidUrl ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-center">
                      <AlertTriangle className="mx-auto mb-2 h-8 w-8 text-amber-500" />
                      <p className="font-semibold text-amber-900">Link Unavailable</p>
                    </div>
                  ) : (
                    <button
                      onClick={() => setIsRedirectDialogOpen(true)}
                      className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 px-6 py-4 text-base font-bold text-white shadow-lg shadow-orange-500/30 hover:from-orange-700 hover:to-amber-700 active:scale-[0.98]"
                    >
                      Visit Official Website <ExternalLink className="h-5 w-5" />
                    </button>
                  )}
                  <div className="mt-4">
                    <ShareJobButton jobTitle={ad.title} jobUrl={adUrl} className="w-full justify-center" />
                  </div>
                  <p className="mt-4 text-center text-xs text-slate-500">You will be redirected to the official website.</p>
                </div>
              </div>

              {/* Details Card */}
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-5 pb-4">
                  <h3 className="font-display text-base font-bold text-slate-900">Details</h3>
                </div>
                <div className="divide-y divide-slate-50 p-2">
                  {[
                    { icon: <Tag className="h-4 w-4 text-orange-600" />, label: 'Category', value: ad.category, color: 'text-orange-700' },
                    { icon: <Calendar className="h-4 w-4 text-indigo-600" />, label: 'Valid From', value: ad.startDate, color: 'text-indigo-700' },
                    { icon: <Calendar className="h-4 w-4 text-pink-600" />, label: 'Valid Till', value: ad.expiryDate, color: !isActive ? 'text-red-600 font-bold' : 'text-pink-700' },
                    { icon: <Building2 className="h-4 w-4 text-teal-600" />, label: 'Organization', value: ad.organizationName, color: 'text-teal-700' },
                  ].map(({ icon, label, value, color }) => (
                    <div key={label} className="flex items-center gap-3 rounded-xl px-3 py-3">
                      <span className="shrink-0">{icon}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-slate-500">{label}</p>
                        <p className={`text-sm font-semibold ${color} truncate`}>{value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Related Advertisements */}
        {relatedAds.length > 0 && (
          <div className="mt-16">
            <h2 className="font-display text-2xl font-bold text-slate-900 mb-2">More in {ad.category}</h2>
            <p className="text-sm text-slate-600 mb-6">Other {ad.category.toLowerCase()} you might be interested in</p>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {relatedAds.map(item => <AdvertisementCard key={item.id} advertisement={item} />)}
            </div>
          </div>
        )}
      </div>

      {/* Mobile Sticky */}
      {isActive && hasValidUrl && (
        <div className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden shadow-2xl">
          <button
            onClick={() => setIsRedirectDialogOpen(true)}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 px-6 py-4 text-base font-bold text-white shadow-lg shadow-orange-500/25 active:scale-[0.98]"
          >
            Visit Official Website <ExternalLink className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
}

export function RecruitmentDrivesPage() {
  const [drives, setDrives] = useState<RecruitmentDrive[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(false);
    apiClient.get<{ items: RecruitmentDrive[] }>('/recruitment-drives')
      .then(({ data }) => {
        if (active) setDrives(data.items);
      })
      .catch((error: unknown) => {
        console.error('Unable to load public recruitment drives.', error);
        if (active) {
          setDrives([]);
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
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold text-slate-900">Recruitment Drives</h1>
      <p className="mt-1 text-sm text-slate-600">
        Large-scale campus and lateral hiring campaigns.
      </p>
      {isLoading ? (
        <p className="mt-8 text-sm text-slate-500">Loading recruitment drives...</p>
      ) : loadError ? (
        <div className="mt-8 flex flex-col items-start gap-3">
          <p className="text-sm text-rose-700">Recruitment drives could not be loaded.</p>
          <Button size="sm" onClick={() => setReloadKey((key) => key + 1)}>Retry</Button>
        </div>
      ) : drives.length > 0 ? (
        <div className="mt-8 grid gap-6 md:grid-cols-2">
        {drives.map((drive) => (
          <Card key={drive.id} hoverable className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img src={drive.companyLogo} alt={drive.companyName} className="h-12 w-12 rounded-xl" />
                <div>
                  <h2 className="font-semibold text-slate-900">{drive.title}</h2>
                  <p className="text-xs text-slate-500">Drive Date: {drive.driveDate}</p>
                </div>
              </div>
              <Badge variant="brand">{drive.rolesCount} Roles</Badge>
            </div>
            <p className="text-sm text-slate-600">{drive.description}</p>
            <Button
              size="sm"
              onClick={() =>
                handleExternalApplicationRedirect({
                  entityType: 'drive',
                  entityId: drive.id,
                  targetUrl: drive.officialRegistrationUrl,
                  employerName: drive.companyName,
                  persistClickEvent: true,
                })
              }
            >
              Register on Official Site <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </Card>
        ))}
        </div>
      ) : (
        <p className="mt-8 text-sm text-slate-500">No recruitment drives are currently available.</p>
      )}
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
      <Card className="space-y-5">
        <div>
          <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-indigo-600">About DigitalAds</p>
          <h1 className="font-display text-3xl font-bold leading-tight text-slate-900">
            Connecting Talent with Opportunities. Building Careers with Confidence.
          </h1>
        </div>
        <div className="space-y-4 text-sm leading-relaxed text-slate-600">
          <p>
            DigitalAds is a modern job discovery and recruitment campaign platform designed to make job searching easier, faster, and more accessible. Our mission is to connect job seekers directly with companies, recruiters, and verified employer application platforms without unnecessary intermediaries.
          </p>
          <p>
            We believe that finding the right job should be simple, transparent, and accessible to everyone. Whether you are a fresher searching for your first opportunity, an experienced professional looking for career growth, or a company searching for talented candidates, DigitalAds provides a platform to bring both sides together.
          </p>
          <p>
            Our platform helps candidates discover job openings, internships, walk-in interviews, recruitment drives, and career opportunities across multiple industries and locations.
          </p>
        </div>
      </Card>

      <div className="grid gap-6 sm:grid-cols-2">
        <Card className="space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">Our Mission</h2>
          <div className="space-y-3 text-sm leading-relaxed text-slate-600">
            <p>
              Our mission is to simplify the recruitment journey by providing a centralized platform where candidates can discover genuine career opportunities and connect directly with employers.
            </p>
            <p>
              We aim to reduce the gap between job seekers and recruiters through accessible job information, transparent communication, and a simple application process.
            </p>
          </div>
        </Card>

        <Card className="space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">Our Vision</h2>
          <div className="space-y-3 text-sm leading-relaxed text-slate-600">
            <p>
              Our vision is to become a trusted job discovery platform that empowers individuals to build successful careers while helping organizations connect with the right talent.
            </p>
            <p>
              We aspire to create a recruitment ecosystem where opportunities are easy to discover and accessible to everyone.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}

export function SiteContactPage() {
  const [contact, setContact] = useState({
    contactEmail: 'jyothikariparthi2@gmail.com',
    phoneNumber: '9849291479',
  });
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    apiClient.get<{ settings: { contactEmail: string; phoneNumber: string } }>('/settings')
      .then(({ data }) => {
        if (active) setContact(data.settings);
      })
      .catch((error: unknown) => {
        console.error('Unable to load public contact settings.', error);
        if (active) setLoadError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      {loadError && (
        <p className="mx-auto max-w-3xl px-4 pt-6 text-sm text-amber-700" role="status">
          Could not load the latest contact information; showing the saved site defaults.
        </p>
      )}
      <StaticInfoPage
        title="Contact Us"
        description="Employers and recruitment teams can reach out about verified job advertisements, walk-in announcements, and hiring campaigns."
        contactName="Kariparthi Jyothi"
        contactEmail={contact.contactEmail}
        phoneNumber={contact.phoneNumber}
      />
    </>
  );
}

export function StaticInfoPage({
  title,
  description,
  contactName,
  contactEmail,
  phoneNumber,
}: {
  title: string;
  description: string;
  contactName?: string;
  contactEmail?: string;
  phoneNumber?: string;
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <Card className="space-y-4">
        <h1 className="font-display text-3xl font-bold text-slate-900">{title}</h1>
        <p className="text-sm leading-relaxed text-slate-600">{description}</p>
        {contactName && (
          <p className="text-sm text-slate-600">
            Name: <span className="font-medium text-slate-900">{contactName}</span>
          </p>
        )}
        {contactEmail && (
          <p className="text-sm text-slate-600">
            Email:{' '}
            <a className="font-medium text-indigo-700 hover:underline" href={`mailto:${contactEmail}`}>
              {contactEmail}
            </a>
          </p>
        )}
        {phoneNumber && (
          <p className="text-sm text-slate-600">
            Phone:{' '}
            <a className="font-medium text-indigo-700 hover:underline" href={`tel:${phoneNumber}`}>
              {phoneNumber}
            </a>
          </p>
        )}
      </Card>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-white to-indigo-50">
      <div className="mx-auto max-w-md px-4 text-center">
        {/* Animated 404 */}
        <div className="relative mx-auto mb-8 h-32 w-32">
          <div className="absolute inset-0 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 opacity-20 blur-2xl animate-pulse" />
          <div className="relative flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-indigo-50 to-purple-50 border-4 border-white shadow-xl">
            <span className="font-display text-5xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              404
            </span>
          </div>
        </div>
        
        <h1 className="font-display text-3xl font-bold text-slate-900">Page Not Found</h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          The page or job advertisement you are looking for could not be found. It may have been removed or is temporarily unavailable.
        </p>
        <Link to={ROUTES.HOME} className="mt-8 inline-block">
          <button className="rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 hover:from-indigo-700 hover:to-purple-700 transition-all">
            Return to Home
          </button>
        </Link>
      </div>
    </div>
  );
}
