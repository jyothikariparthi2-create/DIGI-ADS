import { type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/Card';
import { cn } from '@/utils/cn';

interface QuickActionCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  to: string;
  color?: 'indigo' | 'emerald' | 'amber' | 'violet' | 'orange' | 'sky';
}

const colorVariants = {
  indigo: 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100',
  emerald: 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100',
  amber: 'bg-amber-50 text-amber-600 group-hover:bg-amber-100',
  violet: 'bg-violet-50 text-violet-600 group-hover:bg-violet-100',
  orange: 'bg-orange-50 text-orange-600 group-hover:bg-orange-100',
  sky: 'bg-sky-50 text-sky-600 group-hover:bg-sky-100',
};

export function QuickActionCard({
  title,
  description,
  icon: Icon,
  to,
  color = 'indigo',
}: QuickActionCardProps) {
  return (
    <Link to={to} className="group">
      <Card className="flex items-start gap-4 transition-all hover:shadow-md hover:-translate-y-0.5">
        <div className={cn('rounded-xl p-3 transition-colors', colorVariants[color])}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors">
            {title}
          </h3>
          <p className="mt-0.5 text-sm text-slate-500">{description}</p>
        </div>
      </Card>
    </Link>
  );
}
