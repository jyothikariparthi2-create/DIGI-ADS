import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Visual style variant */
  variant?: 'primary' | 'secondary' | 'accent' | 'outline' | 'ghost' | 'danger';
  /** Size preset */
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  /** Shows a spinner and disables the button */
  loading?: boolean;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-xl font-semibold leading-none ' +
    'transition-all duration-150 cursor-pointer select-none ' +
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3730A3] focus-visible:ring-offset-2 ' +
    'disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]';

  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-gradient-to-r from-[#3730A3] to-[#2563EB] text-white shadow-sm ' +
      'hover:brightness-110 hover:-translate-y-px hover:shadow-md hover:shadow-indigo-200/50',
    secondary:
      'bg-slate-900 text-white shadow-sm ' +
      'hover:bg-slate-800 hover:-translate-y-px hover:shadow-md',
    accent:
      'bg-gradient-to-r from-[#F97316] to-[#EF4444] text-white shadow-sm ' +
      'hover:brightness-110 hover:-translate-y-px hover:shadow-md hover:shadow-orange-200/50',
    outline:
      'border-[1.5px] border-slate-200 bg-white text-slate-700 ' +
      'hover:border-[#3730A3] hover:text-[#3730A3] hover:bg-indigo-50/60',
    ghost:
      'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
    danger:
      'bg-gradient-to-r from-[#DC2626] to-[#B91C1C] text-white shadow-sm ' +
      'hover:brightness-110 hover:-translate-y-px hover:shadow-md hover:shadow-red-200/50',
  };

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    xs: 'h-7 px-2.5 text-xs rounded-lg',
    sm: 'h-9 px-3.5 text-sm',
    md: 'h-10 px-4 text-sm',
    lg: 'h-12 px-6 text-base',
    xl: 'h-14 px-8 text-lg',
  };

  return (
    <button
      className={cn(base, variants[variant], sizes[size], className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <>
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          <span>Loading…</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
