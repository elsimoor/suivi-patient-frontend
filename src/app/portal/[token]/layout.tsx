'use client';

import React from 'react';
import Link from 'next/link';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { ArrowRight, Camera, CheckSquare, Globe, History, MessageSquare, Sparkles } from 'lucide-react';
import { PatientShell, type PatientView } from '@/components/PatientShell';
import { PortalTokenProvider, usePortalToken } from '@/components/portal/PortalTokenContext';
import { PORTAL_LANG_OPTIONS } from '@/components/portal/portalI18n';
import { cn } from '@/lib/utils';

function getActiveView(pathname: string, token: string): PatientView {
  const base = `/portal/${token}`;
  if (pathname === `${base}/overview` || pathname.startsWith(`${base}/overview/`)) {
    return 'overview';
  }
  if (pathname === `${base}/care` || pathname.startsWith(`${base}/care/`)) {
    return 'care';
  }
  if (pathname === `${base}/messages` || pathname.startsWith(`${base}/messages/`)) {
    return 'messages';
  }
  if (pathname === `${base}/faq` || pathname.startsWith(`${base}/faq/`)) {
    return 'faq';
  }
  return 'checkins';
}

function getRouteForView(view: PatientView, token: string): string {
  const base = `/portal/${token}`;
  switch (view) {
    case 'overview':
      return `${base}/overview`;
    case 'care':
      return `${base}/care`;
    case 'messages':
      return `${base}/messages`;
    case 'faq':
      return `${base}/faq`;
    case 'checkins':
    default:
      return base;
  }
}

function PortalTokenLayoutInner({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname() || '';
  const {
    token,
    portal,
    lang,
    setLang,
    dir,
    t,
    sessionUsername,
    messages,
    checklist,
    completedChecklistCount,
    pastSubmissions,
    handleSignOut,
  } = usePortalToken();

  if (!portal) return null;

  const base = `/portal/${token}`;
  const activeView = getActiveView(pathname, token);
  const checklistRemaining = Math.max(0, checklist.length - completedChecklistCount);
  const unreadDentistCount = messages.filter((m) => m.sender === 'dentist').length;

  const showTopTabStrip =
    pathname === base ||
    pathname === `${base}/` ||
    pathname === `${base}/history` ||
    pathname.startsWith(`${base}/history/`);

  const topTabs = [
    {
      href: base,
      label: t.tabs.submit,
      icon: Camera,
      active: pathname === base || pathname === `${base}/`,
    },
    {
      href: `${base}/history`,
      label: t.tabs.history,
      icon: History,
      active: pathname === `${base}/history` || pathname.startsWith(`${base}/history/`),
      badge: pastSubmissions.length || undefined,
    },
    {
      href: `${base}/care`,
      label: t.tabs.carePlan,
      icon: CheckSquare,
      active: pathname === `${base}/care` || pathname.startsWith(`${base}/care/`),
      badge: checklistRemaining || undefined,
    },
    {
      href: `${base}/messages`,
      label: t.tabs.messages,
      icon: MessageSquare,
      active: pathname === `${base}/messages` || pathname.startsWith(`${base}/messages/`),
      badge: messages.length || undefined,
    },
  ];

  return (
    <PatientShell
      activeView={activeView}
      onSelectView={(view) => {
        router.push(getRouteForView(view, token));
      }}
      patientName={portal.patientName}
      username={sessionUsername || portal.patientName}
      unreadCount={unreadDentistCount}
      checklistRemaining={checklistRemaining}
      onSignOut={handleSignOut}
    >
      <div dir={dir} className="mx-auto max-w-4xl">
        {/* Newer Check-In Round Available Banner */}
        {portal.latestRound && portal.latestRound.token && portal.latestRound.token !== token && (
          <div className="mb-4 flex flex-col gap-3 rounded-xl border border-teal-600/35 bg-teal-700/10 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-teal-500/40 dark:bg-teal-500/10">
            <div className="flex items-start gap-2.5">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" strokeWidth={1.75} />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">
                  Round {portal.latestRound.roundNumber} check-in is ready
                </p>
                <p className="text-xs text-muted-foreground">
                  Your dentist sent a new follow-up request. Switch to it now without needing a new link.
                </p>
              </div>
            </div>
            <Link
              href={`/portal/${portal.latestRound.token}`}
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3.5 text-xs font-medium text-white transition-colors hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
            >
              Open Round {portal.latestRound.roundNumber}
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
          </div>
        )}

        {/* Compact FR / AR / EN Language Switcher */}
        <div className="mb-3 flex items-center justify-end">
          <div
            role="group"
            aria-label={t.common.languageLabel}
            className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface p-1"
          >
            <Globe
              className="mx-1.5 h-3.5 w-3.5 text-muted-foreground"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            {PORTAL_LANG_OPTIONS.map((option) => {
              const active = lang === option.code;
              return (
                <button
                  key={option.code}
                  type="button"
                  onClick={() => setLang(option.code)}
                  aria-pressed={active}
                  className={cn(
                    'rounded-lg px-2.5 py-1 text-[11px] font-semibold tracking-wide transition-colors',
                    active
                      ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950'
                      : 'text-muted-foreground hover:bg-surface-muted hover:text-foreground',
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {showTopTabStrip && (
          <nav
            aria-label={t.tabs.ariaLabel}
            className="sticky top-2 z-20 mb-5 grid grid-cols-4 gap-1 rounded-2xl border border-border bg-surface/95 p-1 backdrop-blur-sm"
          >
            {topTabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={cn(
                    'relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-[11px] font-medium transition-colors',
                    tab.active
                      ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950'
                      : 'text-muted-foreground hover:bg-surface-muted hover:text-foreground',
                  )}
                >
                  <div className="relative">
                    <Icon className="h-4 w-4" strokeWidth={1.75} />
                    {tab.badge && tab.badge > 0 && !tab.active ? (
                      <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-teal-700 px-1 text-[9px] font-semibold tabular-nums text-white dark:bg-teal-500 dark:text-slate-950">
                        {tab.badge}
                      </span>
                    ) : null}
                  </div>
                  <span>{tab.label}</span>
                </Link>
              );
            })}
          </nav>
        )}

        {children}
      </div>
    </PatientShell>
  );
}

export default function PortalTokenLayout({ children }: { children: React.ReactNode }) {
  const params = useParams<{ token: string }>();
  const token = params?.token || '';

  return (
    <PortalTokenProvider token={token}>
      <PortalTokenLayoutInner>{children}</PortalTokenLayoutInner>
    </PortalTokenProvider>
  );
}
