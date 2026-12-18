import { type LucideIcon } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { cn } from '@/utils/cn';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: {
    value: number;
    label: string;
    isPositive?: boolean;
  };
  color?: 'indigo' | 'emerald' | 'amber' | 'violet' | 'rose' | 'sky' | 'orange' | 'teal';
  className?: string;
}

const colorVariants = {
  indigo: 'bg-indigo-50 text-indigo-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  amber: 'bg-amber-50 text-amber-600',
  violet: 'bg-violet-50 text-violet-600',
  rose: 'bg-rose-50 text-rose-600',
  sky: 'bg-sky-50 text-sky-600',
  orange: 'bg-orange-50 text-orange-600',
  teal: 'bg-teal-50 text-teal-600',
};

export function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  color = 'indigo',
  className,
}: StatCardProps) {
  return (
    <Card className={cn('flex items-center gap-4', className)}>
      <div className={cn('rounded-xl p-3', colorVariants[color])}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-slate-500 uppercase tracking-wide font-medium">{title}</p>
        <p className="text-2xl font-bold text-slate-900 truncate">{value}</p>
        {trend && (
          <p
            className={cn(
              'mt-1 text-xs font-medium',
              trend.isPositive ? 'text-emerald-600' : 'text-rose-600'
            )}
          >
            {trend.isPositive ? '+' : ''}{trend.value}% {trend.label}
          </p>
        )}
      </div>
    </Card>
  );
}
