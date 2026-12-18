import { useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  Building2,
  Megaphone,
  Tags,
  Users,
  GraduationCap,
  CalendarClock,
  BarChart3,
  Settings,
  UserCircle,
  LogOut,
  Menu,
  X,
  Bell,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ROUTES } from '@/constants';
import { cn } from '@/utils/cn';

/* ─── Nav items ─────────────────────────────────────────────────────────── */
interface AdminNavItem {
  label: string;
  to: string;
  icon: React.ElementType;
  end?: boolean;
  dividerBefore?: boolean;
}

const ADMIN_NAV: AdminNavItem[] = [
  { label: 'Overview',           to: ROUTES.ADMIN_DASHBOARD,  icon: LayoutDashboard, end: true },
  { label: 'Manage Jobs',        to: ROUTES.ADMIN_JOBS,       icon: Briefcase },
  { label: 'Companies',          to: ROUTES.ADMIN_COMPANIES,  icon: Building2 },
  { label: 'Advertisements',     to: ROUTES.ADMIN_ADS,        icon: Megaphone },
  { label: 'Campaigns',           to: ROUTES.ADMIN_CAMPAIGNS,  icon: Megaphone },
  { label: 'Categories',         to: ROUTES.ADMIN_CATEGORIES, icon: Tags },
  { label: 'Walk-in Interviews', to: ROUTES.ADMIN_WALK_INS,   icon: CalendarClock },
  { label: 'Internships',        to: ROUTES.ADMIN_INTERNSHIPS,icon: GraduationCap },
  { label: 'Recruitment Drives', to: ROUTES.ADMIN_DRIVES,     icon: Users },
  { label: 'Analytics',          to: ROUTES.ADMIN_ANALYTICS,  icon: BarChart3, dividerBefore: true },
  { label: 'Settings',           to: ROUTES.ADMIN_SETTINGS,   icon: Settings },
  { label: 'Profile',            to: ROUTES.ADMIN_PROFILE,    icon: UserCircle },
];

/* ─── Sidebar nav item ──────────────────────────────────────────────────── */
function SidebarNavItem({
  item,
  onNavigate,
}: {
  item: AdminNavItem;
  onNavigate: () => void;
}) {
  const Icon = item.icon;
  return (
    <>
      {item.dividerBefore && (
        <hr className="my-1.5 border-slate-100" />
      )}
      <NavLink
        to={item.to}
        end={item.end}
        onClick={onNavigate}
        className={({ isActive }) =>
          cn(
            'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3730A3]',
            isActive
              ? 'bg-indigo-50 text-[#3730A3] font-semibold'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          )
        }
      >
        {({ isActive }) => (
          <>
            <span
              className={cn(
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors',
                isActive ? 'bg-[#3730A3]/10 text-[#3730A3]' : 'text-slate-500'
              )}
            >
              <Icon className="h-4 w-4" />
            </span>
            {item.label}
          </>
        )}
      </NavLink>
    </>
  );
}

/* ─── Admin Layout ──────────────────────────────────────────────────────── */
export function AdminLayout() {
  const { isAuthenticated, user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.ADMIN_LOGIN} replace />;
  }

  /* Derive current page title from active nav item */
  const activePage =
    ADMIN_NAV.find((item) =>
      item.end ? pathname === item.to : pathname.startsWith(item.to)
    )?.label ?? 'Admin';

  return (
    <div className="flex min-h-screen bg-slate-50">

      {/* ── Mobile backdrop ──────────────────────────────────────────── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ── Sidebar ──────────────────────────────────────────────────── */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white',
          'transition-transform duration-200 ease-in-out',
          'lg:static lg:translate-x-0',
          sidebarOpen ? 'translate-x-0 shadow-xl' : '-translate-x-full'
        )}
        aria-label="Admin sidebar navigation"
      >
        {/* Sidebar header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-5">
          <Link
            to={ROUTES.ADMIN_DASHBOARD}
            className="flex items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3730A3]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#3730A3] to-[#2563EB]">
              <Megaphone className="h-4 w-4 text-white" />
            </span>
            <span className="font-display text-lg font-bold text-slate-900">
              Digital<span className="text-[#3730A3]">Ads</span>
            </span>
          </Link>
          <button
            type="button"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3" aria-label="Admin navigation">
          {ADMIN_NAV.map((item) => (
            <SidebarNavItem
              key={item.to}
              item={item}
              onNavigate={() => setSidebarOpen(false)}
            />
          ))}
        </nav>

        {/* Sidebar footer — user info + sign out */}
        <div className="shrink-0 border-t border-slate-100 p-3">
          <div className="mb-2 flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name ?? 'Admin'}
                className="h-8 w-8 rounded-full border border-slate-200 object-cover"
              />
            ) : (
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                {user?.name?.charAt(0) ?? 'A'}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{user?.name}</p>
              <p className="truncate text-xs text-slate-500">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* ── Main area ────────────────────────────────────────────────── */}
      <div className="flex min-w-0 flex-1 flex-col">

        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          {/* Mobile menu toggle + page title */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-xl p-2 text-slate-600 transition-colors hover:bg-slate-100 lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Admin</p>
              <h1 className="font-display text-lg font-bold text-slate-900 leading-none">
                {activePage}
              </h1>
            </div>
          </div>

          {/* Right side: notifications + public link + avatar */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3730A3]"
            >
              <Bell className="h-4.5 w-4.5" />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-orange-500" />
            </button>

            <Link
              to={ROUTES.HOME}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-900 sm:flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3730A3]"
              aria-label="View public site"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              View Site
            </Link>

            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name ?? 'Admin'}
                className="h-9 w-9 rounded-full border border-slate-200 object-cover"
              />
            ) : (
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
                {user?.name?.charAt(0) ?? 'A'}
              </span>
            )}
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8" id="admin-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
