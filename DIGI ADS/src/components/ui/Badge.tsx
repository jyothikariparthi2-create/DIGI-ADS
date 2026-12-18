import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface BadgeProps {
  variant?: 'default' | 'brand' | 'secondary' | 'accent' | 'success' | 'warning' | 'error' | 'outline';
  size?: 'sm' | 'md';
  dot?: boolean;
  className?: string;
  children: ReactNode;
}

export function Badge({
  variant = 'default',
  size = 'sm',
  dot = false,
  className,
  children,
}: BadgeProps) {
  const variants: Record<NonNullable<BadgeProps['variant']>, string> = {
    default:   'bg-slate-100 text-slate-700 border-slate-200',
    brand:     'bg-indigo-50 text-indigo-700 border-indigo-200',
    secondary: 'bg-blue-50 text-blue-700 border-blue-200',
    accent:    'bg-orange-50 text-orange-700 border-orange-200',
    success:   'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning:   'bg-amber-50 text-amber-700 border-amber-200',
    error:     'bg-red-50 text-red-700 border-red-200',
    outline:   'bg-transparent text-slate-700 border-slate-300',
  };

  const sizes: Record<NonNullable<BadgeProps['size']>, string> = {
    sm: 'px-2 py-0.5 text-[0.6875rem]',
    md: 'px-2.5 py-1 text-xs',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-medium leading-none',
        variants[variant],
        sizes[size],
        className
      )}
    >
      {dot && (
        <span
          className={cn(
            'h-1.5 w-1.5 rounded-full',
            variant === 'success' && 'bg-emerald-500',
            variant === 'warning' && 'bg-amber-500',
            variant === 'error'   && 'bg-red-500',
            variant === 'brand'   && 'bg-indigo-500',
            variant === 'default' && 'bg-slate-500'
          )}
        />
      )}
      {children}
    </span>
  );
}
