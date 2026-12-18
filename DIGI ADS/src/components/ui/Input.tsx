import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  /** Icon rendered on the left inside the input */
  leadingIcon?: ReactNode;
  /** Icon or element rendered on the right inside the input */
  trailingElement?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, id, className, leadingIcon, trailingElement, ...props }, ref) => {
    const inputId = id || props.name;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            {label}
          </label>
        )}

        <div className="relative flex items-center">
          {leadingIcon && (
            <span className="pointer-events-none absolute left-3.5 flex items-center text-slate-400">
              {leadingIcon}
            </span>
          )}

          <input
            ref={ref}
            id={inputId}
            className={cn(
              'h-10 w-full rounded-xl border-[1.5px] border-slate-200 bg-white px-3.5 text-sm text-slate-900',
              'placeholder:text-slate-400 transition-all duration-150',
              'hover:border-slate-300',
              'focus:border-[#3730A3] focus:outline-none focus:ring-3 focus:ring-[#3730A3]/10',
              'disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed',
              error && 'border-red-400 focus:border-red-500 focus:ring-red-500/10',
              !!leadingIcon && 'pl-10',
              !!trailingElement && 'pr-10',
              className
            )}
            aria-describedby={
              error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined
            }
            aria-invalid={error ? true : undefined}
            {...props}
          />

          {trailingElement && (
            <span className="absolute right-3 flex items-center">{trailingElement}</span>
          )}
        </div>

        {error && (
          <p id={`${inputId}-error`} role="alert" className="mt-1.5 flex items-center gap-1 text-xs text-red-600">
            <span className="inline-block h-1 w-1 rounded-full bg-red-600" />
            {error}
          </p>
        )}
        {!error && helperText && (
          <p id={`${inputId}-helper`} className="mt-1.5 text-xs text-slate-500">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
