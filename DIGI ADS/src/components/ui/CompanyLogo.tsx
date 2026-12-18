import { useState } from 'react';
import { cn } from '@/utils/cn';

export interface CompanyLogoProps {
  src: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  xs: 'h-7 w-7 rounded-lg text-xs',
  sm: 'h-9 w-9 rounded-lg text-xs',
  md: 'h-12 w-12 rounded-xl text-sm',
  lg: 'h-16 w-16 rounded-2xl text-base',
  xl: 'h-20 w-20 rounded-2xl text-lg',
};

/** Derives the initials (up to 2 chars) from the company name */
function getInitials(name: string) {
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

/** Simple hash → one of the brand-safe background colours */
const BG_COLORS = [
  'bg-indigo-100 text-indigo-700',
  'bg-blue-100 text-blue-700',
  'bg-violet-100 text-violet-700',
  'bg-teal-100 text-teal-700',
  'bg-orange-100 text-orange-700',
  'bg-pink-100 text-pink-700',
];

function pickColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return BG_COLORS[Math.abs(hash) % BG_COLORS.length];
}

export function CompanyLogo({ src, name, size = 'md', className }: CompanyLogoProps) {
  const [errored, setErrored] = useState(false);
  const sizeClass = SIZE_MAP[size];
  const colorClass = pickColor(name);

  if (errored || !src) {
    return (
      <span
        className={cn(
          'inline-flex shrink-0 items-center justify-center border border-slate-100 font-bold',
          sizeClass,
          colorClass,
          className
        )}
        aria-label={name}
      >
        {getInitials(name)}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={`${name} logo`}
      loading="lazy"
      onError={() => setErrored(true)}
      className={cn(
        'shrink-0 border border-slate-100/80 bg-white object-contain',
        sizeClass,
        className
      )}
    />
  );
}
