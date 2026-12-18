import { Link } from 'react-router-dom';
import { MapPin, Calendar, Users, Briefcase, ExternalLink, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import type { RecruitmentCampaign } from '@/types';

interface CampaignCardProps {
  campaign: RecruitmentCampaign;
}

export function CampaignCard({ campaign }: CampaignCardProps) {
  const isUpcoming = new Date(campaign.startDate) > new Date();
  const isActive = new Date(campaign.startDate) <= new Date() && new Date(campaign.endDate) >= new Date();
  const isCompleted = new Date(campaign.endDate) < new Date();

  const statusBadge = () => {
    if (isCompleted) {
      return <Badge variant="outline" className="text-slate-500 bg-slate-50">Completed</Badge>;
    }
    if (isUpcoming) {
      return <Badge className="text-indigo-700 bg-indigo-50 border-indigo-200">Upcoming</Badge>;
    }
    if (isActive) {
      return <Badge variant="brand" className="text-green-700 bg-green-50 border-green-200">Active</Badge>;
    }
    return null;
  };

  return (
    <div className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-indigo-200">
      {/* Banner Image */}
      {campaign.bannerImage && (
        <div className="relative h-32 overflow-hidden bg-gradient-to-br from-indigo-500 to-purple-600">
          <img
            src={campaign.bannerImage}
            alt={campaign.title}
            className="h-full w-full object-cover opacity-90"
          />
          {campaign.isFeatured && (
            <div className="absolute top-3 right-3">
              <span className="inline-flex items-center gap-1 rounded-full bg-yellow-400/90 backdrop-blur-sm px-2.5 py-0.5 text-xs font-bold text-yellow-900">
                <TrendingUp className="h-3 w-3" /> Featured
              </span>
            </div>
          )}
        </div>
      )}
      
      <div className="p-5 space-y-4">
        {/* Header */}
        <div className="flex items-start gap-3">
          <img
            src={campaign.companyLogo}
            alt={campaign.companyName}
            className="h-11 w-11 rounded-xl border border-slate-100 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <Link
              to={`/recruitment-campaigns/${campaign.slug}`}
              className="font-semibold text-slate-900 hover:text-indigo-700 transition-colors line-clamp-2 leading-snug"
            >
              {campaign.title}
            </Link>
            <p className="mt-0.5 text-xs text-slate-500">{campaign.companyName}</p>
          </div>
        </div>

        {/* Description */}
        <p className="text-sm text-slate-600 line-clamp-2">
          {campaign.description}
        </p>

        {/* Meta info */}
        <div className="flex flex-wrap gap-2">
          {statusBadge()}
          <Badge className="text-xs">
            <Briefcase className="h-3 w-3" />
            {campaign.numberOfOpenings ? `${campaign.numberOfOpenings} Openings` : `${campaign.jobRoles.length} Roles`}
          </Badge>
          <Badge className="text-xs">
            <Users className="h-3 w-3" />
            {campaign.experienceRange}
          </Badge>
        </div>

        {/* Location and Mode */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <span className="flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" />
            {campaign.locations.slice(0, 2).join(', ')}
            {campaign.locations.length > 2 && ` +${campaign.locations.length - 2}`}
          </span>
          <span className="text-slate-300">•</span>
          <span className="font-medium text-indigo-700">{campaign.recruitmentMode}</span>
        </div>

        {/* Dates */}
        <div className="flex items-center gap-2 text-xs text-slate-500 border-t border-slate-100 pt-3">
          <Calendar className="h-3.5 w-3.5" />
          <span>
            {new Date(campaign.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} 
            {' - '}
            {new Date(campaign.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
          </span>
        </div>

        {/* Action */}
        <Link
          to={`/recruitment-campaigns/${campaign.slug}`}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-bold text-indigo-700 transition-all hover:bg-indigo-100 active:scale-95"
        >
          View Campaign
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
