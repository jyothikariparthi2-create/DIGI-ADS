import type { EmploymentType } from '@/types';
import { cn } from '@/utils/cn';

interface JobTypeBadgeProps {
  type: EmploymentType;
  className?: string;
}

const TYPE_STYLES: Record<EmploymentType, { badge: string; dot: string }> = {
  'Full-time':  { badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',  dot: 'bg-indigo-500' },
  'Part-time':  { badge: 'bg-sky-50 text-sky-700 border-sky-200',           dot: 'bg-sky-500' },
  Contract:     { badge: 'bg-amber-50 text-amber-700 border-amber-200',     dot: 'bg-amber-500' },
  Internship:   { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  Temporary:    { badge: 'bg-slate-100 text-slate-700 border-slate-200',    dot: 'bg-slate-400' },
};

export function JobTypeBadge({ type, className }: JobTypeBadgeProps) {
  const style = TYPE_STYLES[type];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[0.6875rem] font-semibold leading-none',
        style.badge,
        className
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', style.dot)} />
      {type}
    </span>
  );
}
