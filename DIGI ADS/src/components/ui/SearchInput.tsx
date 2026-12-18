import type { InputHTMLAttributes } from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  onClear?: () => void;
  /** Extra wrapper className */
  wrapperClassName?: string;
}

export function SearchInput({
  value,
  onClear,
  className,
  wrapperClassName,
  ...props
}: SearchInputProps) {
  return (
    <div className={cn('relative flex items-center', wrapperClassName)}>
      <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400 transition-colors" />
      <input
        type="search"
        value={value}
        className={cn(
          'h-10 w-full rounded-xl border-[1.5px] border-slate-200 bg-white pl-10 pr-9',
          'text-sm text-slate-900 placeholder:text-slate-400',
          'transition-all duration-150',
          'hover:border-slate-300',
          'focus:border-[#3730A3] focus:outline-none focus:ring-3 focus:ring-[#3730A3]/10',
          className
        )}
        {...props}
      />
      {Boolean(value) && onClear && (
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear search"
          className="absolute right-2.5 flex h-6 w-6 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
