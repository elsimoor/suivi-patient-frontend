'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Cloud,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  Users,
  X,
} from 'lucide-react';
import {
  clearDentistSession,
  getDentistDisplayName,
  getDentistMe,
  getDentistSessionEmail,
} from '@/lib/api';
import { useTheme } from '@/components/ThemeProvider';
import { NotificationBell } from '@/components/NotificationBell';
import { cn } from '@/lib/utils';

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  matchPrefix?: string[];
  external?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
    matchPrefix: ['/dashboard', '/follow-ups'],
  },
  {
    label: 'Patients',
    href: '/patients',
    icon: Users,
    matchPrefix: ['/patients'],
  },
  {
    label: 'Messages',
    href: '/messages',
    icon: MessageSquareText,
    matchPrefix: ['/messages'],
  },
  {
    label: 'Settings',
    href: '/settings',
    icon: Settings,
    matchPrefix: ['/settings'],
  },
  {
    label: 'Patient Portal',
    href: '/portal/login',
    icon: ExternalLink,
    external: true,
  },
];

function getInitials(name?: string | null): string {
  if (!name) return 'DR';
  const parts = name
    .replace(/^dr\.?\s+/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'DR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function DentistShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme, mounted } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dentistEmail, setDentistEmail] = useState<string>('');
  const [displayName, setDisplayName] = useState<string>('Dr. Monir');

  useEffect(() => {
    const cachedEmail = getDentistSessionEmail();
    const cachedName = getDentistDisplayName();
    if (cachedEmail) setDentistEmail(cachedEmail);
    if (cachedName) setDisplayName(cachedName);

    let active = true;
    getDentistMe()
      .then((me) => {
        if (!active) return;
        if (me.email) setDentistEmail(me.email);
        if (me.displayName) setDisplayName(me.displayName);
      })
      .catch(() => {
        // handled by DentistAuthGuard
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const handleSignOut = () => {
    clearDentistSession();
    router.replace('/login');
  };

  const isActive = (item: NavItem) => {
    if (item.external) return false;
    if (!pathname) return false;
    if (item.matchPrefix) {
      return item.matchPrefix.some((prefix) => pathname.startsWith(prefix));
    }
    return pathname === item.href;
  };

  const SidebarContent = (
    <div className="flex h-full flex-col bg-white dark:bg-slate-900">
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-5 dark:border-slate-800">
        <Link href="/dashboard" className="group flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-teal-500 text-white shadow-soft transition-transform duration-200 group-hover:scale-105">
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 5.5c-1.8-1.6-4.5-1.4-5.7.6-1 1.7-.7 4.2-.2 6.2.4 1.7.7 3.6 1.1 5.4.3 1.2 1.8 1.3 2.3.2l1.2-2.7c.5-1.1 2.1-1.1 2.6 0l1.2 2.7c.5 1.1 2 1 2.3-.2.4-1.8.7-3.7 1.1-5.4.5-2 .8-4.5-.2-6.2-1.2-2-3.9-2.2-5.7-.6Z" />
            </svg>
          </div>
          <div className="min-w-0 leading-tight">
            <span className="block truncate text-[15px] font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Suivi Patient
            </span>
            <span className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-teal-600 dark:text-teal-400">
              <Cloud className="h-3 w-3" />
              Cloud Care
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close menu"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Role Pill */}
      <div className="px-4 pt-4">
        <div className="flex items-center gap-2 rounded-xl border border-sky-200/80 bg-sky-50/70 px-3 py-2 text-xs font-semibold text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          <span>Dentist Role · Full Access</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Dentist workspace">
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Clinical Workspace
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);

          if (item.external) {
            return (
              <a
                key={item.href}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className="group mt-3 flex items-center justify-between rounded-xl border border-dashed border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50/70 hover:text-teal-700 dark:border-slate-800 dark:text-slate-300 dark:hover:border-teal-800 dark:hover:bg-teal-950/40 dark:hover:text-teal-300"
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 text-slate-400 transition-colors group-hover:text-teal-600 dark:group-hover:text-teal-400" />
                  {item.label}
                </span>
                <span className="text-[11px] font-semibold opacity-70">↗</span>
              </a>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150',
                active
                  ? 'bg-gradient-to-r from-sky-600 to-teal-500 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white',
              )}
            >
              <Icon
                className={cn(
                  'h-4 w-4 shrink-0',
                  active ? 'text-white' : 'text-slate-400 dark:text-slate-500',
                )}
              />
              <span className="truncate">{item.label}</span>
              {active && (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-white/90" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Profile & Controls */}
      <div className="border-t border-slate-200/80 p-3 dark:border-slate-800">
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-teal-500 text-xs font-bold text-white shadow-sm">
              {getInitials(displayName)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                {displayName}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {dentistEmail || 'clinic@monirdentist.com'}
              </p>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {mounted ? (
                theme === 'dark' ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-400" />
                    Light
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5 text-slate-600" />
                    Dark
                  </>
                )
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 opacity-50" />
                  Theme
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-rose-600 transition-colors hover:border-rose-200 hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-900 dark:text-rose-400 dark:hover:border-rose-900 dark:hover:bg-rose-950/50"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Desktop Fixed Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200/80 dark:border-slate-800 lg:block">
        {SidebarContent}
      </aside>

      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/90 lg:hidden">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Menu className="h-4 w-4" />
          </button>
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-600 to-teal-500 text-white">
              <Cloud className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Suivi Patient
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-1.5">
          <NotificationBell role="dentist" placement="bottom-right" />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {mounted && theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="fixed inset-y-0 left-0 w-64 border-r border-slate-200 shadow-2xl dark:border-slate-800"
            >
              {SidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="min-h-screen lg:pl-64">
        {/* Desktop Top Header Strip */}
        <div className="sticky top-0 z-20 hidden h-14 items-center justify-end gap-3 border-b border-slate-200/70 bg-white/80 px-6 backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-900/80 lg:flex">
          <NotificationBell role="dentist" placement="bottom-right" />
        </div>
        <div className="min-h-screen">{children}</div>
      </div>
    </div>
  );
}
