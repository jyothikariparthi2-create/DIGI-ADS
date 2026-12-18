import { Link } from 'react-router-dom';
import { MapPin, Calendar, Clock, IndianRupee, Building2, ExternalLink } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import type { Internship } from '@/types';

interface InternshipCardProps {
  internship: Internship;
}

export function InternshipCard({ internship }: InternshipCardProps) {
  const isExpired = new Date(internship.applicationDeadline) < new Date();

  return (
    <div className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-indigo-200">
      <div className="h-1.5 w-full bg-gradient-to-r from-indigo-400 via-purple-500 to-pink-500" />

      <div className="p-5 space-y-4">
        {/* Header */}
        <div className="flex items-start gap-3">
          <img
            src={internship.companyLogo}
            alt={internship.companyName}
            className="h-11 w-11 rounded-xl border border-slate-100 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <Link
              to={`/internships/${internship.slug}`}
              className="font-semibold text-slate-900 hover:text-indigo-700 transition-colors line-clamp-2 leading-snug"
            >
              {internship.title}
            </Link>
            <p className="mt-0.5 text-xs text-slate-500">{internship.companyName}</p>
          </div>
        </div>

        {/* Meta info */}
        <div className="flex flex-wrap gap-2">
          <Badge variant="brand" className="text-xs">
            <IndianRupee className="h-3 w-3" />
            {internship.stipend}
          </Badge>
          <Badge className="text-xs">
            <Clock className="h-3 w-3" />
            {internship.duration}
          </Badge>
          <Badge className="text-xs">
            <MapPin className="h-3 w-3" />
            {internship.location}
          </Badge>
          <Badge className="text-xs">
            <Building2 className="h-3 w-3" />
            {internship.workMode}
          </Badge>
        </div>

        {/* Skills */}
        <div className="flex flex-wrap gap-1.5">
          {internship.requiredSkills.slice(0, 4).map(skill => (
            <span
              key={skill}
              className="inline-block rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600"
            >
              {skill}
            </span>
          ))}
          {internship.requiredSkills.length > 4 && (
            <span className="inline-block rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
              +{internship.requiredSkills.length - 4}
            </span>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs text-slate-500">
          <span className="flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            Deadline: {new Date(internship.applicationDeadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
          </span>
          {isExpired && (
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
              Expired
            </span>
          )}
        </div>

        {/* Action */}
        <Link
          to={`/internships/${internship.slug}`}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-bold text-indigo-700 transition-all hover:bg-indigo-100 active:scale-95"
        >
          View Details
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
