import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Phone,
  Mail,
  Heart,
  Share2,
  MessageCircle,
  AtSign,
} from 'lucide-react';
import { ROUTES } from '@/constants';

/* ─── Data ──────────────────────────────────────────────────────────────── */
const EXPLORE_LINKS = [
  { label: 'Find Jobs',          to: ROUTES.JOBS },
  { label: 'Companies',          to: ROUTES.COMPANIES },
  { label: 'Internships',        to: ROUTES.INTERNSHIPS },
  { label: 'Walk-in Interviews', to: ROUTES.WALK_INS },
  { label: 'Recruitment Drives', to: ROUTES.RECRUITMENT_DRIVES },
];

const INFO_LINKS = [
  { label: 'Contact Us',           to: ROUTES.CONTACT },
  { label: 'Privacy Policy',       to: ROUTES.PRIVACY },
  { label: 'Terms & Conditions',   to: ROUTES.TERMS },
];

const SOCIAL_LINKS = [
  {
    icon: Share2,
    label: 'Digital Ads on LinkedIn',
    href: 'https://linkedin.com',
  },
  {
    icon: AtSign,
    label: 'Digital Ads on X (Twitter)',
    href: 'https://x.com',
  },
  {
    icon: MessageCircle,
    label: 'Digital Ads Community',
    href: 'https://youtube.com',
  },
];

/* ─── Sub-components ────────────────────────────────────────────────────── */
function FooterHeading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-4 font-display text-sm font-semibold uppercase tracking-widest text-slate-900">
      {children}
    </h3>
  );
}

function FooterLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <li>
      <Link
        to={to}
        className="group inline-flex items-center gap-1 text-sm text-slate-500 transition-colors duration-150 hover:text-[#3730A3]"
      >
        {children}
        <ArrowUpRight className="h-3 w-3 opacity-0 -translate-y-0.5 translate-x-0.5 transition-all duration-150 group-hover:opacity-100" />
      </Link>
    </li>
  );
}

/* ─── Footer ────────────────────────────────────────────────────────────── */
export function Footer({
  siteName,
  contactEmail,
  phoneNumber,
}: {
  siteName: string;
  contactEmail: string;
  phoneNumber: string;
}) {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-200 bg-white" aria-label="Site footer">

      {/* ── Main columns ──────────────────────────────────────────────── */}
      <div className="mx-auto max-w-7xl px-4 pb-10 pt-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">

          {/* Col 1: Brand */}
          <div className="sm:col-span-2 lg:col-span-1">
            {/* Logo */}
            <Link
              to={ROUTES.HOME}
              className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3730A3]"
              aria-label={`${siteName} — Home`}
            >
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#3730A3] to-[#2563EB] font-display text-sm font-extrabold tracking-tighter text-white shadow-sm">
                DA
              </span>
              <span className="font-display text-xl font-extrabold tracking-tight text-slate-900">
                {siteName}
              </span>
            </Link>

            <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-500">
              A job discovery platform connecting job seekers with verified employers.
            </p>

            {/* Contact snippets */}
            <div className="mt-5 space-y-2 text-xs text-slate-400">
              <span className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 shrink-0 text-[#3730A3]/60" />
                {phoneNumber}
              </span>
              <span className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 shrink-0 text-[#3730A3]/60" />
                {contactEmail}
              </span>
            </div>

            {/* Social links */}
            <div className="mt-5 flex items-center gap-2">
              {SOCIAL_LINKS.map(({ icon: Icon, label, href }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition-all duration-150 hover:border-[#3730A3]/30 hover:bg-indigo-50 hover:text-[#3730A3]"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Col 2: Explore */}
          <div>
            <FooterHeading>Explore</FooterHeading>
            <ul className="space-y-2.5">
              {EXPLORE_LINKS.map((link) => (
                <FooterLink key={link.to} to={link.to}>
                  {link.label}
                </FooterLink>
              ))}
            </ul>
          </div>

          {/* Col 4: Information */}
          <div>
            <FooterHeading>Information</FooterHeading>
            <ul className="space-y-2.5">
              {INFO_LINKS.map((link) => (
                <FooterLink key={link.to} to={link.to}>
                  {link.label}
                </FooterLink>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* ── Gradient divider ──────────────────────────────────────────── */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-slate-200 to-transparent" />

      {/* ── Bottom strip ──────────────────────────────────────────────── */}
      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-3 text-xs text-slate-500 sm:flex-row">
          <p>© {year} {siteName}. All rights reserved.</p>

          <p className="flex items-center gap-1.5 font-medium text-slate-600">
            Discover Opportunities. Explore Careers. Apply Directly.
          </p>

          <p className="flex items-center gap-1 text-slate-400">
            Made with <Heart className="h-3 w-3 fill-rose-500 text-rose-500" /> in India
          </p>
        </div>
      </div>
    </footer>
  );
}
