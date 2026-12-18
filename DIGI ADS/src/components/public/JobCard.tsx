import { Link } from 'react-router-dom';
import { MapPin, Briefcase, Clock, ExternalLink, Sparkles, IndianRupee, CheckCircle2 } from 'lucide-react';
import type { JobAdvertisement } from '@/types';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { JobTypeBadge } from '@/components/ui/JobTypeBadge';
import { Button } from '@/components/ui/Button';
import { CompanyLogo } from '@/components/ui/CompanyLogo';
import { GoogleFormApplyLink } from '@/components/public/GoogleFormApplyLink';

interface JobCardProps {
  job: JobAdvertisement;
}

export function JobCard({ job }: JobCardProps) {
  return (
    <Card hoverable noPadding className="flex flex-col overflow-hidden">
      {/* Featured stripe */}
      {job.isFeatured && (
        <div className="h-1 w-full bg-gradient-to-r from-[#3730A3] to-[#2563EB]" />
      )}

      <div className="flex flex-1 flex-col gap-5 p-5">
        {/* Header row */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <CompanyLogo src={job.companyLogo} name={job.companyName} size="md" />
            <div className="min-w-0">
              <Link
                to={`/jobs/${job.slug}`}
                className="line-clamp-1 font-display text-sm font-semibold text-slate-900 transition-colors hover:text-[#3730A3]"
              >
                {job.title}
              </Link>
              <p className="mt-0.5 text-sm text-slate-500">{job.companyName}</p>
            </div>
          </div>
          {job.isFeatured && (
            <Badge variant="brand" className="shrink-0 gap-1">
              <Sparkles className="h-3 w-3" />
              Featured
            </Badge>
          )}
        </div>

        {/* Meta chips */}
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1 text-xs text-slate-600">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            {job.location}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1 text-xs text-slate-600">
            <Briefcase className="h-3.5 w-3.5 text-slate-400" />
            {job.experienceRange}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1 text-xs text-slate-600">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            {job.workMode}
          </span>
        </div>

        {/* Skills + employment type */}
        <div className="flex flex-wrap items-center gap-1.5">
          <JobTypeBadge type={job.employmentType} />
          {job.requiredSkills.slice(0, 3).map((skill) => (
            <Badge key={skill} variant="default">
              {skill}
            </Badge>
          ))}
          {job.requiredSkills.length > 3 && (
            <Badge variant="outline" className="text-slate-400">
              +{job.requiredSkills.length - 3}
            </Badge>
          )}
        </div>

        {/* Footer row */}
        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4">
          <div>
            <p className="text-[0.65rem] font-medium uppercase tracking-wider text-slate-400">Compensation</p>
            <p className="mt-0.5 inline-flex items-center gap-1 text-sm font-bold text-slate-900">
              <IndianRupee className="h-3.5 w-3.5" />
              {job.salaryRange}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link to={`/jobs/${job.slug}`}>
              <Button variant="outline" size="sm">
                Details
              </Button>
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
    </Card>
  );
}
