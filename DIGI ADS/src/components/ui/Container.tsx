import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface ContainerProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  /** Make max-width narrower for reading-focused layouts */
  narrow?: boolean;
  /** Make max-width even more narrow for forms / auth pages */
  xs?: boolean;
}

export function Container({ children, narrow = false, xs = false, className, ...props }: ContainerProps) {
  return (
    <div
      className={cn(
        'mx-auto w-full px-4 sm:px-6 lg:px-8',
        xs      ? 'max-w-2xl'  :
        narrow  ? 'max-w-4xl'  :
                  'max-w-7xl',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
