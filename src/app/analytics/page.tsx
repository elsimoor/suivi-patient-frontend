'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/StatusBadge';
import { listFollowUps } from '@/lib/api';
import type { FollowUp, FollowUpStatus } from '@/lib/types';
import { cn, formatRelativeTime } from '@/lib/utils';

const RED_FLAG_REGEX = /bleeding|fever|swelling|urgent\s*red\s*flag/i;

function getLatestPain(item: FollowUp): number | null {
  if (!item.submissions || item.submissions.length === 0) return null;
  for (let i = item.submissions.length - 1; i >= 0; i -= 1) {
    const level = item.submissions[i]?.painLevel;
    if (typeof level === 'number' && level > 0) return level;
  }
  return null;
}

function getLatestNote(item: FollowUp): string {
  if (!item.submissions || item.submissions.length === 0) return '';
  for (let i = item.submissions.length - 1; i >= 0; i -= 1) {
    const note = item.submissions[i]?.patientNote;
    if (typeof note === 'string' && note.trim()) return note.trim();
  }
  return '';
}

function isFollowUpOverdue(item: FollowUp): boolean {
  if (!item.dueDate || item.status === 'completed') return false;
  const due = new Date(item.dueDate).getTime();
  return !Number.isNaN(due) && due < Date.now();
}

function isUrgentCase(item: FollowUp): boolean {
  if (item.status === 'completed') return false;
  const latestPain = getLatestPain(item);
  if (latestPain !== null && latestPain >= 7) return true;
  return RED_FLAG_REGEX.test(getLatestNote(item));
}

function getAttentionReasons(item: FollowUp): { label: string; tone: 'rose' | 'amber' | 'orange' }[] {
  const reasons: { label: string; tone: 'rose' | 'amber' | 'orange' }[] = [];
  if (item.status === 'completed') return reasons;

  const latestPain = getLatestPain(item);
  const latestNote = getLatestNote(item);
  if (latestPain !== null && latestPain >= 7) {
    reasons.push({ label: `Pain ${latestPain}/10`, tone: 'rose' });
  }
  const match = latestNote.match(RED_FLAG_REGEX);
  if (match) {
    reasons.push({ label: match[0], tone: 'rose' });
  }
  if (isFollowUpOverdue(item)) {
    reasons.push({ label: 'Overdue', tone: 'orange' });
  }
  if (item.status === 'needs_retake') {
    reasons.push({ label: 'Needs Retake', tone: 'amber' });
  }
  return reasons;
}

const STATUS_SEGMENTS: {
  key: FollowUpStatus;
  label: string;
  barClass: string;
  dotClass: string;
}[] = [
  {
    key: 'pending',
    label: 'Pending',
    barClass: 'bg-slate-400 dark:bg-slate-500',
    dotClass: 'bg-slate-400 dark:bg-slate-500',
  },
  {
    key: 'photos_received',
    label: 'Photos Received',
    barClass: 'bg-teal-600 dark:bg-teal-500',
    dotClass: 'bg-teal-600 dark:bg-teal-500',
  },
  {
    key: 'needs_retake',
    label: 'Needs Retake',
    barClass: 'bg-amber-500 dark:bg-amber-400',
    dotClass: 'bg-amber-500 dark:bg-amber-400',
  },
  {
    key: 'completed',
    label: 'Completed',
    barClass: 'bg-emerald-600 dark:bg-emerald-500',
    dotClass: 'bg-emerald-600 dark:bg-emerald-500',
  },
];

function formatPercent(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 100);
}

export default function AnalyticsPage() {
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const items = await listFollowUps();
      setFollowUps(items);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load analytics';
      toast.error(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const metrics = useMemo(() => {
    const total = followUps.length;
    const byStatus: Record<FollowUpStatus, number> = {
      pending: 0,
      photos_received: 0,
      needs_retake: 0,
      completed: 0,
    };

    let respondedCount = 0;
    let retakeCount = 0;
    let urgentCount = 0;
    const painScores: number[] = [];
    const painBuckets = {
      low: 0,
      moderate: 0,
      high: 0,
    };

    for (const item of followUps) {
      if (item.status in byStatus) {
        byStatus[item.status] += 1;
      }

      const hasSubmission = (item.submissions?.length || 0) > 0;
      if (hasSubmission) {
        respondedCount += 1;
      }

      const hadRetake =
        item.status === 'needs_retake' ||
        (item.dentistFeedback || []).some((f) => f.action === 'needs_retake');
      if (hadRetake) {
        retakeCount += 1;
      }

      if (isUrgentCase(item)) {
        urgentCount += 1;
      }

      const latestPain = getLatestPain(item);
      if (latestPain !== null) {
        painScores.push(latestPain);
        if (latestPain <= 3) painBuckets.low += 1;
        else if (latestPain <= 6) painBuckets.moderate += 1;
        else painBuckets.high += 1;
      }
    }

    const avgPain =
      painScores.length > 0
        ? Math.round((painScores.reduce((sum, v) => sum + v, 0) / painScores.length) * 10) / 10
        : null;

    const attentionRows = followUps
      .map((item) => ({
        followUp: item,
        reasons: getAttentionReasons(item),
        urgent: isUrgentCase(item),
        latestPain: getLatestPain(item),
      }))
      .filter((row) => row.reasons.length > 0)
      .sort((a, b) => {
        if (a.urgent !== b.urgent) return a.urgent ? -1 : 1;
        const aTime = new Date(a.followUp.updatedAt || a.followUp.createdAt).getTime() || 0;
        const bTime = new Date(b.followUp.updatedAt || b.followUp.createdAt).getTime() || 0;
        return bTime - aTime;
      })
      .slice(0, 8);

    return {
      total,
      byStatus,
      responseRate: formatPercent(respondedCount, total),
      completionRate: formatPercent(byStatus.completed, total),
      retakeRate: formatPercent(retakeCount, total),
      avgPain,
      painCount: painScores.length,
      painBuckets,
      urgentCount,
      attentionRows,
    };
  }, [followUps]);

  const painDistribution = [
    {
      key: 'low',
      label: 'Low (0–3)',
      count: metrics.painBuckets.low,
      pct: formatPercent(metrics.painBuckets.low, metrics.painCount),
      barClass: 'bg-emerald-600 dark:bg-emerald-500',
    },
    {
      key: 'moderate',
      label: 'Moderate (4–6)',
      count: metrics.painBuckets.moderate,
      pct: formatPercent(metrics.painBuckets.moderate, metrics.painCount),
      barClass: 'bg-amber-500 dark:bg-amber-400',
    },
    {
      key: 'high',
      label: 'High (7–10)',
      count: metrics.painBuckets.high,
      pct: formatPercent(metrics.painBuckets.high, metrics.painCount),
      barClass: 'bg-rose-600 dark:bg-rose-500',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Analytics
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Clinical follow-up performance, response rates, and pain overview.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => loadData(true)}
          disabled={refreshing}
          aria-label="Refresh analytics"
        >
          <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} strokeWidth={1.75} />
          <span className="hidden sm:inline">Refresh</span>
        </Button>
      </div>

      {/* KPI Cards (all clickable -> deep-link filtered Dashboard) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <KpiCard
          label="Total Follow-Ups"
          value={String(metrics.total)}
          href="/dashboard?filter=all&allRounds=1"
          loading={loading}
        />
        <KpiCard
          label="Response Rate"
          value={`${metrics.responseRate}%`}
          href="/dashboard?filter=photos_received&allRounds=1"
          loading={loading}
        />
        <KpiCard
          label="Completion Rate"
          value={`${metrics.completionRate}%`}
          href="/dashboard?filter=completed&allRounds=1"
          loading={loading}
        />
        <KpiCard
          label="Retake Rate"
          value={`${metrics.retakeRate}%`}
          href="/dashboard?filter=needs_retake&allRounds=1"
          loading={loading}
        />
        <KpiCard
          label="Avg Pain Score"
          value={metrics.avgPain !== null ? `${metrics.avgPain}/10` : '—'}
          href="/dashboard?filter=all&pain=any&allRounds=1"
          loading={loading}
        />
        <KpiCard
          label="Urgent Cases"
          value={String(metrics.urgentCount)}
          href="/dashboard?filter=urgent&allRounds=1"
          accent={metrics.urgentCount > 0 ? 'rose' : 'default'}
          loading={loading}
        />
      </div>

      {/* Breakdown & Pain Distribution */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Status Breakdown */}
        <section className="rounded-xl border border-border bg-surface p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-teal-700 dark:text-teal-400" strokeWidth={1.75} />
              <h2 className="text-sm font-semibold text-foreground">Status Breakdown</h2>
            </div>
            <span className="text-xs tabular-nums text-muted-foreground">
              {metrics.total} total
            </span>
          </div>

          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-4 w-full rounded-full" />
              <div className="grid grid-cols-2 gap-3">
                {[1, 2, 3, 4].map((idx) => (
                  <Skeleton key={idx} className="h-10 w-full rounded-lg" />
                ))}
              </div>
            </div>
          ) : (
            <>
              <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-surface-muted">
                {metrics.total > 0 &&
                  STATUS_SEGMENTS.map((seg) => {
                    const count = metrics.byStatus[seg.key];
                    const width = (count / metrics.total) * 100;
                    if (width <= 0) return null;
                    return (
                      <Link
                        key={seg.key}
                        href={`/dashboard?filter=${seg.key}&allRounds=1`}
                        className={cn('h-full transition-opacity hover:opacity-80', seg.barClass)}
                        style={{ width: `${width}%` }}
                        title={`View ${seg.label} (${count})`}
                      />
                    );
                  })}
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                {STATUS_SEGMENTS.map((seg) => {
                  const count = metrics.byStatus[seg.key];
                  const pct = formatPercent(count, metrics.total);
                  return (
                    <Link
                      key={seg.key}
                      href={`/dashboard?filter=${seg.key}&allRounds=1`}
                      className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2.5 transition-colors hover:border-teal-600/50 hover:bg-surface-muted/60 dark:hover:border-teal-500/50"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className={cn('h-2 w-2 shrink-0 rounded-full', seg.dotClass)} />
                        <span className="truncate text-xs font-medium text-foreground">
                          {seg.label}
                        </span>
                      </div>
                      <div className="ml-2 shrink-0 text-right tabular-nums">
                        <span className="text-sm font-semibold text-foreground">{count}</span>
                        <span className="ml-1.5 text-[11px] text-muted-foreground">{pct}%</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </>
          )}
        </section>

        {/* Pain Distribution */}
        <section className="rounded-xl border border-border bg-surface p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-foreground">Pain Distribution</h2>
            <span className="text-xs tabular-nums text-muted-foreground">
              {metrics.painCount} rated
            </span>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((idx) => (
                <div key={idx} className="space-y-1.5">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-2.5 w-full rounded-full" />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {painDistribution.map((band) => (
                <Link
                  key={band.key}
                  href={`/dashboard?filter=all&pain=${band.key}&allRounds=1`}
                  className="block rounded-lg border border-transparent p-2 -mx-2 transition-colors hover:border-border hover:bg-surface-muted/50"
                >
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">{band.label}</span>
                    <span className="tabular-nums text-muted-foreground">
                      <span className="font-semibold text-foreground">{band.count}</span>
                      {' · '}
                      {band.pct}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className={cn('h-full rounded-full transition-all duration-300', band.barClass)}
                      style={{ width: `${band.pct}%` }}
                    />
                  </div>
                </Link>
              ))}
              {metrics.painCount === 0 && (
                <p className="pt-1 text-xs text-muted-foreground">
                  No patient pain scores have been recorded yet.
                </p>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Recent Urgent / Needs Attention Table */}
      <section className="rounded-xl border border-border bg-surface">
        <div className="flex items-center justify-between gap-2 border-b border-border px-5 py-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" strokeWidth={1.75} />
            <h2 className="text-sm font-semibold text-foreground">
              Recent Urgent &amp; Needs Attention
            </h2>
          </div>
          {!loading && (
            <span className="text-xs tabular-nums text-muted-foreground">
              {metrics.attentionRows.length}{' '}
              {metrics.attentionRows.length === 1 ? 'case' : 'cases'}
            </span>
          )}
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            {[1, 2, 3].map((idx) => (
              <Skeleton key={idx} className="h-11 w-full rounded-lg" />
            ))}
          </div>
        ) : metrics.attentionRows.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <CheckCircle2 className="mb-2 h-6 w-6 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
            <p className="text-sm font-medium text-foreground">All clear</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              No urgent, overdue, or retake follow-ups right now.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-surface-muted/40 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  <th className="px-5 py-3">Patient</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Pain</th>
                  <th className="px-4 py-3">Attention Reason</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {metrics.attentionRows.map(({ followUp, reasons, latestPain }) => (
                  <tr
                    key={followUp._id}
                    className="transition-colors hover:bg-surface-muted/40"
                  >
                    <td className="px-5 py-3">
                      <Link
                        href={`/follow-ups/${followUp._id}`}
                        className="font-medium text-foreground hover:text-teal-700 dark:hover:text-teal-400"
                      >
                        {followUp.patientName}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={followUp.status} />
                    </td>
                    <td className="px-4 py-3 tabular-nums text-xs">
                      {latestPain !== null ? (
                        <span
                          className={cn(
                            'font-semibold',
                            latestPain >= 7
                              ? 'text-rose-700 dark:text-rose-400'
                              : latestPain >= 4
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-emerald-700 dark:text-emerald-400',
                          )}
                        >
                          {latestPain}/10
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {reasons.map((reason) => (
                          <span
                            key={reason.label}
                            className={cn(
                              'rounded-full border px-2 py-0.5 text-[11px] font-medium tabular-nums',
                              reason.tone === 'rose' &&
                                'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-300',
                              reason.tone === 'amber' &&
                                'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/50 dark:text-amber-300',
                              reason.tone === 'orange' &&
                                'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-900/70 dark:bg-orange-950/50 dark:text-orange-300',
                            )}
                          >
                            {reason.label}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums text-muted-foreground">
                      {formatRelativeTime(followUp.updatedAt || followUp.createdAt)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        href={`/follow-ups/${followUp._id}`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:border-teal-600/50 hover:text-teal-700 dark:hover:border-teal-500/50 dark:hover:text-teal-300"
                      >
                        Review
                        <ArrowRight className="h-3 w-3" strokeWidth={1.75} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function KpiCard({
  label,
  value,
  href,
  accent = 'default',
  loading = false,
}: {
  label: string;
  value: string;
  href: string;
  accent?: 'default' | 'rose';
  loading?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        'group block rounded-xl border bg-surface p-4 transition-colors hover:bg-surface-muted/50',
        accent === 'rose'
          ? 'border-rose-200 hover:border-rose-400 dark:border-rose-900/70 dark:hover:border-rose-700'
          : 'border-border hover:border-teal-600/50 dark:hover:border-teal-500/50',
      )}
    >
      <div className="flex items-center justify-between gap-1">
        <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
        <ArrowRight
          className="h-3 w-3 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-700 dark:group-hover:text-teal-400"
          strokeWidth={1.75}
        />
      </div>
      {loading ? (
        <Skeleton className="mt-2 h-7 w-16" />
      ) : (
        <p
          className={cn(
            'mt-1.5 text-2xl font-semibold tracking-tight tabular-nums',
            accent === 'rose'
              ? 'text-rose-700 dark:text-rose-400'
              : 'text-foreground',
          )}
        >
          {value}
        </p>
      )}
    </Link>
  );
}
