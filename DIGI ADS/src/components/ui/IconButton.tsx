import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'ghost' | 'outline' | 'primary';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  children: ReactNode;
  'aria-label': string;
}

export function IconButton({
  variant = 'ghost',
  size = 'md',
  className,
  children,
  ...props
}: IconButtonProps) {
  const variants: Record<NonNullable<IconButtonProps['variant']>, string> = {
    primary:
      'bg-gradient-to-br from-[#3730A3] to-[#2563EB] text-white shadow-sm hover:brightness-110',
    default:
      'bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900',
    ghost:
      'text-slate-500 hover:bg-slate-100 hover:text-slate-900',
    outline:
      'border-[1.5px] border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50',
  };

  const sizes: Record<NonNullable<IconButtonProps['size']>, string> = {
    xs: 'h-6 w-6 rounded-md',
    sm: 'h-8 w-8 rounded-lg',
    md: 'h-10 w-10 rounded-xl',
    lg: 'h-11 w-11 rounded-xl',
  };

  return (
    <button
      type="button"
      className={cn(
        'inline-flex items-center justify-center transition-all duration-150 cursor-pointer ' +
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3730A3] ' +
          'focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
