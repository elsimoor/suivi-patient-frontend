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
  MessageSquareHeart,
  Moon,
  ShieldCheck,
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
  { id: 'messages', label: 'Messages', mobileLabel: 'Chat', icon: MessageSquareHeart },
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
    <div className="min-h-screen bg-gradient-to-b from-sky-50/50 via-slate-50 to-teal-50/30 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900/90">
      {/* Desktop Fixed Left Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900 lg:flex">
        {/* Brand */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 px-5 py-5 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-teal-500 text-white shadow-soft">
              <HeartPulse className="h-5 w-5" />
            </div>
            <div className="min-w-0 leading-tight">
              <span className="block truncate text-[15px] font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Dental Follow-Up
              </span>
              <span className="mt-0.5 block text-[11px] font-medium text-teal-600 dark:text-teal-400">
                Patient Portal
              </span>
            </div>
          </div>
          <NotificationBell role="patient" placement="bottom-left" className="shrink-0" />
        </div>

        {/* Recovery Space Badge */}
        <div className="px-4 pt-4">
          <div className="flex items-center gap-2 rounded-xl border border-teal-200/80 bg-teal-50/80 px-3 py-2 text-xs font-semibold text-teal-700 dark:border-teal-800/60 dark:bg-teal-950/40 dark:text-teal-300">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span>My Recovery Space</span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Patient portal">
          <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Recovery Menu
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
                  'relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-all duration-150',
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
                {badgeCount > 0 && (
                  <span
                    className={cn(
                      'ml-auto inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none',
                      active
                        ? 'bg-white/25 text-white'
                        : item.id === 'messages'
                          ? 'bg-sky-100 text-sky-700 dark:bg-sky-900/70 dark:text-sky-300'
                          : 'bg-teal-100 text-teal-700 dark:bg-teal-900/70 dark:text-teal-300',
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
        <div className="border-t border-slate-200/80 p-3 dark:border-slate-800">
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-sky-600 text-xs font-bold text-white shadow-sm">
                {getInitials(patientName || username)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {patientName || username}
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  @{username}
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
                onClick={onSignOut}
                className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-rose-600 transition-colors hover:border-rose-200 hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-900 dark:text-rose-400 dark:hover:border-rose-900 dark:hover:bg-rose-950/50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Sticky Top Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/90 lg:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-sky-600 to-teal-500 text-white shadow-sm">
            <HeartPulse className="h-4 w-4" />
          </div>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Dental Follow-Up
            </p>
            <p className="truncate text-[10px] font-medium text-teal-600 dark:text-teal-400">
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
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {mounted && theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out"
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-rose-600 transition-colors hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800 dark:text-rose-400 dark:hover:bg-rose-950/50"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="min-h-screen pb-24 lg:pb-10 lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
          {children}
        </div>
      </main>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="Mobile patient navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] pt-1.5 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/95 lg:hidden"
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
                  'relative flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-[10px] font-semibold transition-colors',
                  active
                    ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200',
                )}
              >
                <span className="relative">
                  <Icon className="h-4 w-4" />
                  {badgeCount > 0 && (
                    <span
                      className={cn(
                        'absolute -right-2 -top-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-bold leading-none text-white',
                        item.id === 'messages' ? 'bg-sky-600' : 'bg-teal-600',
                      )}
                    >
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
