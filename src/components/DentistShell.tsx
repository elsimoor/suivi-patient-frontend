'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Moon,
  Settings,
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
    label: 'Follow-Ups',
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
    label: 'Analytics',
    href: '/analytics',
    icon: BarChart3,
    matchPrefix: ['/analytics'],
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
    <div className="flex h-full flex-col bg-surface">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between border-b border-border px-5">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950">
            <svg
              viewBox="0 0 24 24"
              className="h-4.5 w-4.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 5.5c-1.8-1.6-4.5-1.4-5.7.6-1 1.7-.7 4.2-.2 6.2.4 1.7.7 3.6 1.1 5.4.3 1.2 1.8 1.3 2.3.2l1.2-2.7c.5-1.1 2.1-1.1 2.6 0l1.2 2.7c.5 1.1 2 1 2.3-.2.4-1.8.7-3.7 1.1-5.4.5-2 .8-4.5-.2-6.2-1.2-2-3.9-2.2-5.7-.6Z" />
            </svg>
          </div>
          <div className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-semibold tracking-tight text-foreground">
              Suivi Patient
            </span>
            <span className="block text-[11px] text-muted-foreground">
              Clinic Console
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close menu"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-muted hover:text-foreground lg:hidden"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4" aria-label="Dentist workspace">
        <p className="mb-2 px-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          Workspace
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);

          if (item.external) {
            return (
              <div key={item.href} className="pt-3">
                <div className="mb-2 border-t border-border" />
                <a
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" strokeWidth={1.75} />
                    {item.label}
                  </span>
                  <span className="text-xs opacity-60">↗</span>
                </a>
              </div>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                active
                  ? 'bg-teal-700/10 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300'
                  : 'text-muted-foreground hover:bg-surface-muted hover:text-foreground',
              )}
            >
              <Icon
                className={cn(
                  'h-4 w-4 shrink-0',
                  active ? 'text-teal-700 dark:text-teal-400' : 'text-muted-foreground',
                )}
                strokeWidth={1.75}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Profile & Controls */}
      <div className="border-t border-border p-3">
        <div className="flex items-center gap-2.5 px-1.5 pb-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-xs font-semibold text-foreground">
            {getInitials(displayName)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-foreground">
              {displayName}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              {dentistEmail || 'Dentist'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted"
          >
            {mounted ? (
              theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" strokeWidth={1.75} />
                  Light
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                  Dark
                </>
              )
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 opacity-50" strokeWidth={1.75} />
                Theme
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-rose-600 transition-colors hover:border-rose-200 hover:bg-rose-50 dark:text-rose-400 dark:hover:border-rose-900/70 dark:hover:bg-rose-950/40"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop Fixed Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 border-r border-border lg:block">
        {SidebarContent}
      </aside>

      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-surface/95 px-4 backdrop-blur-sm lg:hidden">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground"
          >
            <Menu className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <Link href="/dashboard" className="text-sm font-semibold tracking-tight text-foreground">
            Suivi Patient
          </Link>
        </div>

        <div className="flex items-center gap-1.5">
          <NotificationBell role="dentist" placement="bottom-right" />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground"
          >
            {mounted && theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" strokeWidth={1.75} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.75} />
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
              transition={{ duration: 0.16 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-slate-950/40"
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="fixed inset-y-0 left-0 w-60 border-r border-border shadow-elevated"
            >
              {SidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="min-h-screen lg:pl-60">
        {/* Desktop Top Header Strip */}
        <div className="sticky top-0 z-20 hidden h-14 items-center justify-end gap-3 border-b border-border bg-surface/95 px-6 backdrop-blur-sm lg:flex">
          <NotificationBell role="dentist" placement="bottom-right" />
        </div>
        <div className="min-h-[calc(100vh-3.5rem)]">{children}</div>
      </div>
    </div>
  );
}
