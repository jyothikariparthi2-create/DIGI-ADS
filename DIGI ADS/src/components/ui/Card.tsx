import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  /** Applies lift-on-hover transform and shadow effect */
  hoverable?: boolean;
  /** Use a subtle surface background instead of pure white */
  muted?: boolean;
  /** Remove default padding */
  noPadding?: boolean;
}

export function Card({
  children,
  hoverable = false,
  muted = false,
  noPadding = false,
  className,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-slate-200/80 shadow-sm',
        muted ? 'bg-slate-50' : 'bg-white',
        !noPadding && 'p-6',
        hoverable &&
          'transition-all duration-200 cursor-default hover:-translate-y-0.5 hover:border-indigo-200/70 hover:shadow-lg hover:shadow-indigo-100/40',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
