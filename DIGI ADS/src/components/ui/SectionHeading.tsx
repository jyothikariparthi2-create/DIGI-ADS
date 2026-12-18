import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  /** Pill label above the heading */
  eyebrow?: string;
  action?: ReactNode;
  align?: 'left' | 'center';
  /** Use gradient treatment on the title */
  gradient?: boolean;
  className?: string;
}

export function SectionHeading({
  title,
  subtitle,
  eyebrow,
  action,
  align = 'left',
  gradient = false,
  className,
}: SectionHeadingProps) {
  const isCentered = align === 'center';

  return (
    <div
      className={cn(
        'flex flex-col gap-3',
        isCentered
          ? 'items-center text-center'
          : 'sm:flex-row sm:items-end sm:justify-between',
        className
      )}
    >
      <div className={cn(isCentered && 'max-w-2xl')}>
        {eyebrow && (
          <span className="mb-3 inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-indigo-700">
            {eyebrow}
          </span>
        )}
        <h2
          className={cn(
            'font-display text-2xl font-bold tracking-tight sm:text-3xl',
            gradient
              ? 'bg-gradient-to-r from-[#3730A3] to-[#2563EB] bg-clip-text text-transparent'
              : 'text-slate-900'
          )}
        >
          {title}
        </h2>
        {subtitle && (
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">{subtitle}</p>
        )}
      </div>
      {action && !isCentered && <div className="shrink-0">{action}</div>}
      {action && isCentered && <div className="mt-1">{action}</div>}
    </div>
  );
}
