import { cn } from '@/utils/cn';

export interface LoadingStateProps {
  label?: string;
  /** If true, shows a grid of skeleton cards instead of a spinner */
  skeleton?: boolean;
  /** Number of skeleton cards to render when skeleton=true */
  count?: number;
  className?: string;
}

function SkeletonCard() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex items-center gap-3.5">
        <div className="skeleton h-12 w-12 rounded-xl" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-4 w-3/5 rounded-lg" />
          <div className="skeleton h-3 w-2/5 rounded-lg" />
        </div>
      </div>
      <div className="mt-5 space-y-2">
        <div className="skeleton h-3 w-full rounded-lg" />
        <div className="skeleton h-3 w-5/6 rounded-lg" />
      </div>
      <div className="mt-4 flex gap-2">
        <div className="skeleton h-5 w-14 rounded-full" />
        <div className="skeleton h-5 w-16 rounded-full" />
        <div className="skeleton h-5 w-12 rounded-full" />
      </div>
    </div>
  );
}

export function LoadingState({
  label = 'Loading…',
  skeleton = false,
  count = 6,
  className,
}: LoadingStateProps) {
  if (skeleton) {
    return (
      <div className={cn('grid gap-6 md:grid-cols-2 lg:grid-cols-3', className)}>
        {Array.from({ length: count }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }

  return (
    <div className={cn('flex min-h-[30vh] flex-col items-center justify-center gap-4', className)}>
      <div className="relative h-10 w-10">
        <span className="absolute inset-0 rounded-full border-4 border-indigo-100" />
        <span className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-[#3730A3]" />
      </div>
      <p className="text-sm font-medium text-slate-500">{label}</p>
    </div>
  );
}
