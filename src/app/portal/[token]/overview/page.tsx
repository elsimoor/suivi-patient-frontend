'use client';

import React from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  CalendarCheck2,
  Camera,
  CheckCircle2,
  CheckSquare,
  Clock,
  ExternalLink,
  Lock,
  MessageSquare,
  Star,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { PainTrendChart } from '@/components/PainTrendChart';
import { usePortalToken } from '@/components/portal/PortalTokenContext';
import {
  JOURNEY_STEPS,
  getCountdownLabel,
  getJourneyStepIndex,
} from '@/components/portal/portalData';
import { cn, formatDate, getPainMeta } from '@/lib/utils';

export default function PortalOverviewPage() {
  const {
    token,
    portal,
    t,
    messages,
    checklist,
    completedChecklistCount,
    checklistPct,
    pastSubmissions,
    submittedSummary,
  } = usePortalToken();

  if (!portal) return null;

  const base = `/portal/${token}`;
  const firstName = portal.patientName.split(' ')[0] || 'there';
  const stepIndex = getJourneyStepIndex(portal.status, Boolean(submittedSummary));
  const isNeedsRetake = portal.status === 'needs_retake' && !submittedSummary;
  const countdown = getCountdownLabel(portal.dueDate);

  const journeyLabels: Record<string, string> = {
    requested: t.journey.requested,
    sent: t.journey.sent,
    review: t.journey.review,
    done: t.journey.done,
  };

  const latestPainSub = pastSubmissions.find(
    (s) => typeof s.painLevel === 'number' && s.painLevel > 0,
  );
  const latestPain = latestPainSub?.painLevel ?? null;
  const latestPainMeta = latestPain !== null ? getPainMeta(latestPain) : null;
  const googleReviewUrl = process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL?.trim() || '';
  const showGoogleReviewCard =
    portal.status === 'completed' && (latestPain === null || latestPain <= 3);

  const latestDentistMessage = [...messages]
    .reverse()
    .find((m) => m.sender === 'dentist');

  const statusKey =
    portal.status === 'completed'
      ? 'completed'
      : portal.status === 'photos_received' || submittedSummary
        ? 'under_review'
        : portal.status === 'needs_retake'
          ? 'needs_retake'
          : 'pending';

  const statusHeadline = t.overview.statusHeadlines[statusKey];
  const statusDescription = t.overview.statusDescriptions[statusKey];

  return (
    <div className="space-y-5">
      {/* Welcome header */}
      <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                <CalendarCheck2 className="h-3 w-3" strokeWidth={1.75} />
                {t.overview.badge}
              </span>
              {countdown && (
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium tabular-nums',
                    countdown.urgent
                      ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                      : 'bg-surface-muted text-muted-foreground',
                  )}
                >
                  <Clock className="h-3 w-3" strokeWidth={1.75} />
                  {countdown.text}
                </span>
              )}
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {t.overview.welcomeBack(firstName)}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">{t.overview.subtitle}</p>
          </div>

          <Link href={base} className="shrink-0">
            <Button variant="teal" className="w-full sm:w-auto">
              {portal.status === 'photos_received' || portal.status === 'completed' ? (
                <>
                  <Lock className="h-4 w-4" strokeWidth={1.75} />
                  {t.overview.viewCheckIn}
                </>
              ) : (
                <>
                  <Camera className="h-4 w-4" strokeWidth={1.75} />
                  {isNeedsRetake ? t.overview.retakePhotos : t.overview.startCheckIn}
                </>
              )}
            </Button>
          </Link>
        </div>
      </div>

      {/* Current check-in status card */}
      <div className="rounded-2xl border border-border bg-surface p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              {t.overview.currentStatus}
            </p>
            <h2 className="mt-1 text-base font-semibold text-foreground">{statusHeadline}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{statusDescription}</p>
          </div>
          <Link href={base} className="shrink-0">
            <Button variant="outline" size="sm">
              {t.overview.openCheckIn}
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Button>
          </Link>
        </div>

        {/* 4-step recovery journey */}
        <div className="mt-5 border-t border-border pt-4">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              {t.journey.title}
            </p>
            <span className="text-[11px] font-semibold tabular-nums text-teal-700 dark:text-teal-300">
              {portal.status === 'completed'
                ? t.common.allDone
                : isNeedsRetake
                  ? t.common.retakeRequested
                  : t.common.stepOf(Math.min(stepIndex + 1, 4), 4)}
            </span>
          </div>
          <div className="relative flex items-start justify-between">
            <div className="pointer-events-none absolute left-4 right-4 top-3.5 h-0.5 bg-surface-muted" />
            <div
              className={cn(
                'pointer-events-none absolute left-4 top-3.5 h-0.5 transition-all duration-500',
                portal.status === 'completed'
                  ? 'bg-emerald-500'
                  : isNeedsRetake
                    ? 'bg-amber-400'
                    : 'bg-teal-500',
              )}
              style={{
                width:
                  stepIndex >= 4
                    ? 'calc(100% - 2rem)'
                    : `calc((100% - 2rem) * ${stepIndex / 3})`,
              }}
            />
            {JOURNEY_STEPS.map((step, idx) => {
              const isDone = idx < stepIndex;
              const isCurrent = idx === stepIndex && stepIndex < 4;
              const isRetakeStep = isNeedsRetake && idx === 1;
              return (
                <div key={step.key} className="relative z-10 flex flex-col items-center gap-1.5">
                  <div
                    className={cn(
                      'flex h-7 w-7 items-center justify-center rounded-full border-2 text-[11px] font-semibold tabular-nums',
                      isDone
                        ? portal.status === 'completed'
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : 'border-teal-500 bg-teal-500 text-white'
                        : isRetakeStep
                          ? 'border-amber-500 bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          : isCurrent
                            ? 'border-teal-700 bg-teal-700/10 text-teal-800 dark:border-teal-500 dark:bg-teal-500/15 dark:text-teal-300'
                            : 'border-border bg-surface text-muted-foreground',
                    )}
                  >
                    {isDone ? <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} /> : idx + 1}
                  </div>
                  <span className="text-[10px] font-medium text-muted-foreground">
                    {isRetakeStep ? t.common.retakeShort : journeyLabels[step.key] || step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Compact Stats Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {t.overview.submissions}
          </p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-foreground">
            {pastSubmissions.length}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {t.overview.careTasks}
          </p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-foreground">
            {completedChecklistCount}/{checklist.length}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {t.overview.latestPain}
          </p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-foreground">
            {latestPain !== null ? `${latestPain}/10` : '—'}
          </p>
          {latestPainMeta && (
            <p className="mt-0.5 text-[11px] text-muted-foreground">{latestPainMeta.label}</p>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {t.overview.messages}
          </p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-foreground">
            {messages.length}
          </p>
        </div>
      </div>

      {/* Pain Trend Chart */}
      {pastSubmissions.length > 0 && (
        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-teal-700 dark:text-teal-400" strokeWidth={1.75} />
              <h2 className="text-sm font-semibold text-foreground">{t.overview.painTrendTitle}</h2>
            </div>
            <Link
              href={`${base}/history`}
              className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-300"
            >
              {t.overview.viewHistory}
            </Link>
          </div>
          <PainTrendChart submissions={portal.submissions || []} />
        </div>
      )}

      {/* Quick Action Cards: Care Plan & Latest Message */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href={`${base}/care`}
          className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-teal-500/60"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckSquare
                  className="h-4 w-4 text-teal-700 dark:text-teal-400"
                  strokeWidth={1.75}
                />
                <h2 className="text-sm font-semibold text-foreground">
                  {t.overview.carePlanProgress}
                </h2>
              </div>
              <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs font-semibold tabular-nums text-foreground">
                {checklistPct}%
              </span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {checklist.length === 0
                ? t.overview.noDailyTasks
                : t.overview.tasksCompletedOf(completedChecklistCount, checklist.length)}
            </p>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className={cn(
                  'h-full rounded-full transition-all duration-300',
                  checklistPct === 100 && checklist.length > 0
                    ? 'bg-emerald-500'
                    : 'bg-teal-700 dark:bg-teal-500',
                )}
                style={{ width: `${checklistPct}%` }}
              />
            </div>
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-teal-700 group-hover:underline dark:text-teal-300">
            {t.overview.openCarePlan}
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </span>
        </Link>

        <Link
          href={`${base}/messages`}
          className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-teal-500/60"
        >
          <div>
            <div className="flex items-center gap-2">
              <MessageSquare
                className="h-4 w-4 text-teal-700 dark:text-teal-400"
                strokeWidth={1.75}
              />
              <h2 className="text-sm font-semibold text-foreground">
                {t.overview.latestDentistMessage}
              </h2>
            </div>
            {latestDentistMessage ? (
              <div className="mt-2.5">
                <p className="line-clamp-3 text-xs leading-relaxed text-foreground">
                  {latestDentistMessage.text}
                </p>
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  {formatDate(latestDentistMessage.createdAt, true)}
                </p>
              </div>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">{t.overview.noDentistMessage}</p>
            )}
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-teal-700 group-hover:underline dark:text-teal-300">
            {t.overview.openMessages}
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </span>
        </Link>
      </div>

      {/* Calm Google Review Prompt */}
      {showGoogleReviewCard && (
        <div className="rounded-2xl border border-teal-200/80 bg-teal-50/40 p-5 dark:border-teal-900/60 dark:bg-teal-950/20">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface text-teal-700 border border-border dark:text-teal-400">
                <Star className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  {googleReviewUrl
                    ? 'Thank you for completing your recovery!'
                    : 'Thank you for trusting our care team'}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {googleReviewUrl
                    ? "We're glad you're feeling well. If you have a moment, sharing your experience on Google helps other patients find caring dental support."
                    : "We're glad your follow-up is complete and your recovery is going smoothly. Please reach out anytime if you have questions."}
                </p>
              </div>
            </div>

            {googleReviewUrl && (
              <a
                href={googleReviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0"
              >
                <Button variant="teal" size="sm" className="w-full sm:w-auto">
                  <Star className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Leave a Google Review
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Button>
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
