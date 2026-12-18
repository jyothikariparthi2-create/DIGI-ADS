import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  GraduationCap,
  Users,
  Info,
  Mail,
  Home,
  Zap,
  X,
  Menu,
  ChevronRight,
  Megaphone,
  Tag,
  ExternalLink,
} from 'lucide-react';
import { JOB_POSTING_FORM_URL, ROUTES } from '@/constants';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import { apiClient } from '@/api/client';

/* ─── Navigation item definitions ──────────────────────────────────────── */
interface NavItem {
  label: string;
  to: string;
  icon: React.ElementType;
  end?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Home',         to: ROUTES.HOME,       icon: Home,          end: true },
  { label: 'About',        to: ROUTES.ABOUT,      icon: Info },
  { label: 'Find Jobs',    to: ROUTES.JOBS,       icon: Briefcase },
  { label: 'Companies',    to: ROUTES.COMPANIES,  icon: Building2 },
  { label: 'Internships',  to: ROUTES.INTERNSHIPS, icon: GraduationCap },
  { label: 'Walk-ins', to: ROUTES.WALK_INS, icon: Users },
  { label: 'Campaigns', to: ROUTES.CAMPAIGNS, icon: Megaphone },
  { label: 'Advertisements', to: ROUTES.ADVERTISEMENTS, icon: Tag },
  { label: 'Contact',      to: ROUTES.CONTACT,    icon: Mail },
];

/* ─── Logo ──────────────────────────────────────────────────────────────── */
function DigitalAdsLogo({ size = 'md', siteName }: { size?: 'sm' | 'md'; siteName: string }) {
  const badge = size === 'sm' ? 'h-7 w-7 text-xs rounded-lg' : 'h-9 w-9 text-sm rounded-xl';
  const wordmark = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <Link
      to={ROUTES.HOME}
      className="group inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3730A3] focus-visible:ring-offset-2"
      aria-label={`${siteName} — Home`}
    >
      {/* Icon badge */}
      <span
        className={cn(
          'inline-flex shrink-0 items-center justify-center bg-gradient-to-br from-[#3730A3] to-[#2563EB]',
          'font-display font-extrabold tracking-tighter text-white shadow-sm',
          'transition-transform duration-200 group-hover:scale-105',
          badge
        )}
      >
        DA
      </span>

      {/* Wordmark */}
      <span className={cn('font-display font-extrabold tracking-tight text-slate-900', wordmark)}>
        {siteName}
      </span>
    </Link>
  );
}

/* ─── Header ────────────────────────────────────────────────────────────── */
export function Header({ siteName }: { siteName: string }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const mobileNavRef = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();

  const recordJobPostingClick = () => {
    apiClient.post('/events/clicks', {
      entityType: 'job-posting',
      entityId: 'site-header',
    }).catch((error: unknown) => {
      console.error('Unable to record the Post a Job form click.', error);
    });
  };

  /* Close mobile menu on route change */
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  /* Detect scroll to add shadow / glass effect */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* Trap focus inside mobile drawer */
  useEffect(() => {
    if (!mobileOpen) return;
    const focusable = mobileNavRef.current?.querySelectorAll<HTMLElement>(
      'a, button, [tabindex]:not([tabindex="-1"])'
    );
    focusable?.[0]?.focus();
  }, [mobileOpen]);

  /* Prevent body scroll when mobile nav is open */
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  return (
    <>
      {/* ─── Main header bar ───────────────────────────────────────────── */}
      <header
        className={cn(
          'sticky top-0 z-40 w-full',
          'border-b bg-white/95',
          scrolled
            ? 'border-slate-200 shadow-sm shadow-slate-200/60 backdrop-blur-md'
            : 'border-slate-100 backdrop-blur-sm',
          'transition-all duration-200'
        )}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">

          {/* Logo */}
          <DigitalAdsLogo siteName={siteName} />

          {/* Desktop nav */}
          <nav
            className="hidden items-center gap-0.5 xl:flex"
            aria-label="Primary navigation"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'relative inline-flex items-center gap-1.5 rounded-xl px-3 py-2',
                    'text-sm font-medium transition-all duration-150',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3730A3]',
                    isActive
                      ? 'bg-indigo-50 text-[#3730A3] font-semibold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {item.label}
                    {/* Active indicator underline */}
                    {isActive && (
                      <span className="absolute bottom-0.5 left-1/2 h-0.5 w-4 -translate-x-1/2 rounded-full bg-[#3730A3]" />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Desktop CTA buttons */}
          <div className="hidden items-center gap-2.5 xl:flex">
            <Link to={ROUTES.JOBS}>
              <Button variant="primary" size="sm">
                <Zap className="h-3.5 w-3.5" />
                Explore Jobs
              </Button>
            </Link>
            <a
              href={JOB_POSTING_FORM_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={recordJobPostingClick}
            >
              <Button variant="outline" size="sm">
                <Briefcase className="h-3.5 w-3.5" />
                Post a Job
                <ExternalLink className="h-3 w-3" />
              </Button>
            </a>
          </div>

          {/* Mobile hamburger */}
          <button
            type="button"
            className={cn(
              'inline-flex h-10 w-10 items-center justify-center rounded-xl',
              'text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3730A3]',
              'xl:hidden'
            )}
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* ─── Mobile drawer backdrop ─────────────────────────────────────── */}
      <div
        className={cn(
          'fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-sm transition-opacity duration-200 xl:hidden',
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        )}
        aria-hidden="true"
        onClick={() => setMobileOpen(false)}
      />

      {/* ─── Mobile drawer ──────────────────────────────────────────────── */}
      <div
        id="mobile-nav"
        ref={mobileNavRef}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        className={cn(
          'fixed inset-y-0 right-0 z-40 flex w-72 max-w-[85vw] flex-col bg-white shadow-2xl transition-transform duration-300 ease-in-out xl:hidden',
          mobileOpen ? 'translate-x-0' : 'translate-x-full'
        )}
      >
        {/* Drawer header */}
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
          <DigitalAdsLogo size="sm" siteName={siteName} />
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3730A3]"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Drawer nav links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Mobile navigation">
          <ul className="space-y-0.5" role="list">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center justify-between rounded-xl px-3.5 py-3',
                        'text-sm font-medium transition-colors duration-150',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3730A3]',
                        isActive
                          ? 'bg-indigo-50 text-[#3730A3] font-semibold'
                          : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                      )
                    }
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4 shrink-0 opacity-70" />
                      {item.label}
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Drawer CTA footer */}
        <div className="border-t border-slate-100 p-4 space-y-2.5">
          <Link to={ROUTES.JOBS} onClick={() => setMobileOpen(false)} className="block">
            <Button variant="primary" size="md" className="w-full">
              <Zap className="h-4 w-4" />
              Explore Jobs
            </Button>
          </Link>
          <a
            href={JOB_POSTING_FORM_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              recordJobPostingClick();
              setMobileOpen(false);
            }}
            className="block"
          >
            <Button variant="outline" size="md" className="w-full">
              <Briefcase className="h-4 w-4" />
              Post a Job
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </a>
          <p className="pt-1 text-center text-xs text-slate-400">
            Discover Opportunities. Apply Directly.
          </p>
        </div>
      </div>
    </>
  );
}
