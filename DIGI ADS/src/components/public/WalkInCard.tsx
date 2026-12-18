import { Link } from 'react-router-dom';
import { MapPin, Calendar, Clock, Users, ExternalLink } from 'lucide-react';
import type { WalkInInterview } from '@/types';

interface WalkInCardProps {
  walkIn: WalkInInterview;
}

export function WalkInCard({ walkIn }: WalkInCardProps) {
  const isUpcoming = new Date(walkIn.interviewDate) >= new Date();
  const isPastDeadline = walkIn.lastDateToAttend 
    ? new Date(walkIn.lastDateToAttend) < new Date() 
    : false;

  return (
    <div className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-orange-200">
      <div className="h-1.5 w-full bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500" />

      <div className="p-5 space-y-4">
        {/* Header */}
        <div className="flex items-start gap-3">
          <img
            src={walkIn.companyLogo}
            alt={walkIn.companyName}
            className="h-11 w-11 rounded-xl border border-slate-100 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <Link
              to={`/walk-in-interviews/${walkIn.slug}`}
              className="font-semibold text-slate-900 hover:text-orange-700 transition-colors line-clamp-2 leading-snug"
            >
              {walkIn.title}
            </Link>
            <p className="mt-0.5 text-xs text-slate-500">{walkIn.companyName}</p>
          </div>
        </div>

        {/* Meta info */}
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2 text-slate-600">
            <Calendar className="h-4 w-4 text-orange-600 shrink-0" />
            <span className="font-medium">{walkIn.interviewDate}</span>
            <span className="text-slate-400">•</span>
            <Clock className="h-4 w-4 text-orange-600 shrink-0" />
            <span>{walkIn.interviewTime}</span>
          </div>
          <div className="flex items-start gap-2 text-slate-600">
            <MapPin className="h-4 w-4 text-orange-600 shrink-0 mt-0.5" />
            <span className="line-clamp-1">{walkIn.venue}, {walkIn.city}</span>
          </div>
          <div className="flex items-center gap-2 text-slate-600">
            <Users className="h-4 w-4 text-orange-600 shrink-0" />
            <span>Experience: {walkIn.experienceRange}</span>
          </div>
        </div>

        {/* Skills */}
        <div className="flex flex-wrap gap-1.5">
          {walkIn.requiredSkills.slice(0, 4).map(skill => (
            <span
              key={skill}
              className="inline-block rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600"
            >
              {skill}
            </span>
          ))}
          {walkIn.requiredSkills.length > 4 && (
            <span className="inline-block rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
              +{walkIn.requiredSkills.length - 4}
            </span>
          )}
        </div>

        {/* Status badge */}
        {!isUpcoming || isPastDeadline ? (
          <div className="border-t border-slate-100 pt-3">
            <span className="inline-block rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
              {isPastDeadline ? 'Registration Closed' : 'Interview Completed'}
            </span>
          </div>
        ) : null}

        {/* Action */}
        <Link
          to={`/walk-in-interviews/${walkIn.slug}`}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2.5 text-sm font-bold text-orange-700 transition-all hover:bg-orange-100 active:scale-95"
        >
          View Details
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
