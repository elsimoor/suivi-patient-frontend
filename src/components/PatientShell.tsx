'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import {
  CalendarCheck2,
  ClipboardCheck,
  HeartPulse,
  HelpCircle,
  Home,
  LogOut,
  MessageSquareText,
  Moon,
  Sun,
} from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import { NotificationBell } from '@/components/NotificationBell';
import { cn } from '@/lib/utils';

export type PatientView = 'overview' | 'checkins' | 'care' | 'messages' | 'faq';

interface PatientShellProps {
  activeView: PatientView;
  onSelectView?: (view: PatientView) => void;
  patientName: string;
  username: string;
  unreadCount?: number;
  checklistRemaining?: number;
  onSignOut: () => void;
  children: React.ReactNode;
}

interface NavItem {
  id: PatientView;
  label: string;
  mobileLabel: string;
  icon: React.ElementType;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', mobileLabel: 'Home', icon: Home },
  { id: 'checkins', label: 'Check-Ins', mobileLabel: 'Check-Ins', icon: CalendarCheck2 },
  { id: 'care', label: 'Care Plan', mobileLabel: 'Care', icon: ClipboardCheck },
  { id: 'messages', label: 'Messages', mobileLabel: 'Messages', icon: MessageSquareText },
  { id: 'faq', label: 'FAQ & Safety', mobileLabel: 'FAQ', icon: HelpCircle },
];

function getInitials(name?: string | null): string {
  if (!name) return 'PT';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function PatientShell({
  activeView,
  onSelectView,
  patientName,
  username,
  unreadCount = 0,
  checklistRemaining = 0,
  onSignOut,
  children,
}: PatientShellProps) {
  const router = useRouter();
  const { theme, toggleTheme, mounted } = useTheme();

  const handleSelect = (view: PatientView) => {
    if (onSelectView) {
      onSelectView(view);
    } else {
      router.push(view === 'overview' ? '/portal/dashboard' : `/portal/dashboard?view=${view}`);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop Fixed Left Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-border bg-surface lg:flex">
        {/* Brand */}
        <div className="flex h-16 items-center justify-between gap-2 border-b border-border px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950">
              <HeartPulse className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-semibold tracking-tight text-foreground">
                Dental Follow-Up
              </span>
              <span className="block text-[11px] text-muted-foreground">
                Patient Portal
              </span>
            </div>
          </div>
          <NotificationBell role="patient" placement="bottom-left" className="shrink-0" />
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4" aria-label="Patient portal">
          <p className="mb-2 px-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Menu
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            const badgeCount =
              item.id === 'messages'
                ? unreadCount
                : item.id === 'care'
                  ? checklistRemaining
                  : 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors',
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
                {badgeCount > 0 && (
                  <span
                    className={cn(
                      'ml-auto inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums leading-none',
                      active
                        ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950'
                        : 'bg-surface-muted text-foreground',
                    )}
                  >
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Patient Card & Controls */}
        <div className="border-t border-border p-3">
          <div className="flex items-center gap-2.5 px-1.5 pb-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-xs font-semibold text-foreground">
              {getInitials(patientName || username)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-foreground">
                {patientName || username}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                Patient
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
              onClick={onSignOut}
              className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-rose-600 transition-colors hover:border-rose-200 hover:bg-rose-50 dark:text-rose-400 dark:hover:border-rose-900/70 dark:hover:bg-rose-950/40"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sticky Top Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-surface/95 px-4 backdrop-blur-sm lg:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950">
            <HeartPulse className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold tracking-tight text-foreground">
              Dental Follow-Up
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              {patientName || username}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <NotificationBell role="patient" placement="bottom-right" />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors hover:bg-surface-muted"
          >
            {mounted && theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" strokeWidth={1.75} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.75} />
            )}
          </button>

          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="min-h-screen pb-24 lg:pb-10 lg:pl-60">
        <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
          {children}
        </div>
      </main>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="Mobile patient navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 px-2 pb-[env(safe-area-inset-bottom)] pt-1.5 backdrop-blur-sm lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            const badgeCount =
              item.id === 'messages'
                ? unreadCount
                : item.id === 'care'
                  ? checklistRemaining
                  : 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={cn(
                  'relative flex flex-col items-center justify-center gap-1 rounded-lg py-2 text-[10px] font-medium transition-colors',
                  active
                    ? 'text-teal-700 dark:text-teal-400'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <span className="relative">
                  <Icon className="h-4 w-4" strokeWidth={active ? 2 : 1.75} />
                  {badgeCount > 0 && (
                    <span className="absolute -right-2 -top-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-teal-700 px-1 text-[9px] font-semibold tabular-nums leading-none text-white dark:bg-teal-500 dark:text-slate-950">
                      {badgeCount > 9 ? '9+' : badgeCount}
                    </span>
                  )}
                </span>
                <span className="truncate">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
