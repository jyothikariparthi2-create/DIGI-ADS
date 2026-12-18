import { Link } from 'react-router-dom';
import { MapPin, Briefcase, ExternalLink, CheckCircle, Star } from 'lucide-react';
import type { Company } from '@/types';

interface CompanyCardProps {
  company: Company;
  featured?: boolean;
}

export function CompanyCard({ company, featured = false }: CompanyCardProps) {
  const isHiring = company.activeJobsCount > 0;

  if (featured) {
    return (
      <div className="group relative overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-teal-50 shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-emerald-500/20">
        {/* Featured badge */}
        <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 rounded-full bg-gradient-to-r from-yellow-400 to-orange-500 px-3 py-1 text-xs font-bold text-white shadow-lg">
          <Star className="h-3 w-3 fill-current" />
          Featured
        </div>

        {/* Top accent */}
        <div className="h-2 w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500" />

        <div className="p-6 space-y-5">
          {/* Company header */}
          <div className="flex items-start gap-4">
            <div className="relative shrink-0">
              <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-emerald-100 to-teal-100 opacity-75 blur-sm" />
              <img
                src={company.logo}
                alt={company.name}
                className="relative h-16 w-16 rounded-2xl border-2 border-white shadow-md"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <Link
                  to={`/companies/${company.slug}`}
                  className="font-display text-lg font-bold text-slate-900 hover:text-emerald-700 transition-colors"
                >
                  {company.name}
                </Link>
              </div>
              <p className="mt-1 text-sm font-medium text-emerald-700">{company.industry}</p>
              {company.isVerified && (
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-700">
                  <CheckCircle className="h-3 w-3" /> Verified
                </span>
              )}
            </div>
          </div>

          {/* Description */}
          <p className="text-sm leading-relaxed text-slate-600 line-clamp-3">
            {company.description}
          </p>

          {/* Footer */}
          <div className="flex items-center justify-between border-t border-emerald-100 pt-4">
            <div className="space-y-1 text-xs text-slate-500">
              <p className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" /> {company.headquarters}
              </p>
              <p className="flex items-center gap-1.5">
                <Briefcase className="h-3.5 w-3.5" />
                {isHiring ? (
                  <span className="font-semibold text-emerald-700">
                    {company.activeJobsCount} Open {company.activeJobsCount === 1 ? 'Role' : 'Roles'}
                  </span>
                ) : (
                  <span className="text-slate-400">Not Hiring</span>
                )}
              </p>
            </div>

            <Link
              to={`/companies/${company.slug}`}
              className="rounded-xl border border-emerald-200 bg-emerald-100 px-4 py-2 text-xs font-bold text-emerald-700 transition-all hover:bg-emerald-200 active:scale-95"
            >
              View Profile
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Standard card
  return (
    <div className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-emerald-200">
      <div className="h-1.5 w-full bg-gradient-to-r from-emerald-400 via-teal-500 to-cyan-500" />

      <div className="p-5 space-y-4">
        {/* Company header */}
        <div className="flex items-start gap-3.5">
          <img
            src={company.logo}
            alt={company.name}
            className="h-12 w-12 rounded-xl border border-slate-100 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <Link
                to={`/companies/${company.slug}`}
                className="font-semibold text-slate-900 hover:text-emerald-700 transition-colors line-clamp-1"
              >
                {company.name}
              </Link>
              {company.isVerified && (
                <CheckCircle className="h-4 w-4 shrink-0 text-green-600" />
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-500">{company.industry}</p>
          </div>
        </div>

        {/* Description */}
        <p className="text-sm text-slate-600 line-clamp-3">{company.description}</p>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" /> {company.headquarters}
          </span>
          {isHiring ? (
            <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-700">
              {company.activeJobsCount} Open {company.activeJobsCount === 1 ? 'Role' : 'Roles'}
            </span>
          ) : (
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">
              Not Hiring
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 pt-2">
          <Link
            to={`/companies/${company.slug}`}
            className="flex-1 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-center text-xs font-bold text-emerald-700 transition-all hover:bg-emerald-100 active:scale-95"
          >
            View Profile
          </Link>
          {company.website && (
            <a
              href={company.website}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-all hover:border-slate-300 hover:bg-slate-50 active:scale-95"
            >
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
