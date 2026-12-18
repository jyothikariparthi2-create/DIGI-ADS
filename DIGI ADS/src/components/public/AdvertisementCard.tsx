import { Link } from 'react-router-dom';
import { Calendar, ExternalLink, Tag, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import type { PromotionalAdvertisement } from '@/types';

interface AdvertisementCardProps {
  advertisement: PromotionalAdvertisement;
}

export function AdvertisementCard({ advertisement }: AdvertisementCardProps) {
  const isActive = new Date(advertisement.expiryDate) >= new Date();

  return (
    <div className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-orange-200">
      {/* Thumbnail/Banner */}
      <div className="relative h-48 overflow-hidden bg-gradient-to-br from-orange-500 to-amber-600">
        <img
          src={advertisement.thumbnailImage || advertisement.bannerImage}
          alt={advertisement.title}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
        
        {/* Badges overlay */}
        <div className="absolute top-3 left-3 right-3 flex items-start justify-between">
          <Badge className="text-xs bg-white/90 backdrop-blur-sm text-slate-700 border-slate-200">
            <Tag className="h-3 w-3" />
            {advertisement.category}
          </Badge>
          
          {advertisement.isFeatured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-yellow-400/90 backdrop-blur-sm px-2.5 py-0.5 text-xs font-bold text-yellow-900">
              <TrendingUp className="h-3 w-3" /> Featured
            </span>
          )}
        </div>

        {/* Title overlay */}
        <div className="absolute bottom-3 left-3 right-3">
          <h3 className="font-display text-lg font-bold text-white drop-shadow-lg line-clamp-2">
            {advertisement.title}
          </h3>
        </div>
      </div>

      <div className="p-5 space-y-4">
        {/* Organization */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {advertisement.organizationName}
          </p>
        </div>

        {/* Description */}
        <p className="text-sm text-slate-600 line-clamp-3">
          {advertisement.description}
        </p>

        {/* Validity */}
        <div className="flex items-center gap-2 text-xs text-slate-500 border-t border-slate-100 pt-3">
          <Calendar className="h-3.5 w-3.5" />
          <span>
            Valid till {new Date(advertisement.expiryDate).toLocaleDateString('en-IN', { 
              day: 'numeric', 
              month: 'short', 
              year: 'numeric' 
            })}
          </span>
          {!isActive && (
            <span className="ml-auto rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
              Expired
            </span>
          )}
        </div>

        {/* Action */}
        <Link
          to={`/advertisements/${advertisement.slug}`}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2.5 text-sm font-bold text-orange-700 transition-all hover:bg-orange-100 active:scale-95"
        >
          View Details
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
