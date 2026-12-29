'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  Cloud,
  Copy,
  ExternalLink,
  HardDrive,
  History,
  Image as ImageIcon,
  KeyRound,
  Lock,
  MessageCircle,
  MessageSquareText,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/StatusBadge';
import { CreateFollowUpModal } from '@/components/CreateFollowUpModal';
import {
  getAnalyticsSummary,
  getDentistDisplayName,
  getHealth,
  listFollowUps,
} from '@/lib/api';
import {
  getAngleLabel,
  type AnalyticsSummary,
  type FollowUp,
  type FollowUpStatus,
  type HealthResponse,
} from '@/lib/types';
import {
  buildMagicPortalUrl,
  buildWhatsAppUrl,
  cn,
  formatDate,
  formatRelativeTime,
  getPainMeta,
} from '@/lib/utils';

type FilterTab = 'all' | 'overdue' | FollowUpStatus;

const FILTER_TABS: { key: FilterTab; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'pending', label: 'Pending' },
  { key: 'photos_received', label: 'Photos Received' },
  { key: 'needs_retake', label: 'Needs Retake' },
  { key: 'completed', label: 'Completed' },
];

const ACTIVE_STATUS_PRIORITY: Record<FollowUpStatus, number> = {
  needs_retake: 3,
  photos_received: 2,
  pending: 1,
  completed: 0,
};

function getFollowUpTimestamp(item: FollowUp): number {
  const raw = item.updatedAt || item.createdAt;
  const ts = raw ? new Date(raw).getTime() : 0;
  return Number.isNaN(ts) ? 0 : ts;
}

function getPatientIdentityKey(item: FollowUp): string {
  if (item.localPatientId?.trim()) {
    return `local:${item.localPatientId.trim()}`;
  }
  if (item.patientAuth?.username?.trim()) {
    return `user:${item.patientAuth.username.trim().toLowerCase()}`;
  }
  if (item.patientEmail?.trim()) {
    return `email:${item.patientEmail.trim().toLowerCase()}`;
  }
  const phoneDigits = (item.patientPhone || '').replace(/\D/g, '');
  if (phoneDigits) {
    return `phone:${phoneDigits}`;
  }
  return `name:${(item.patientName || '').trim().toLowerCase()}`;
}

function compareFollowUpsForPrimary(a: FollowUp, b: FollowUp): number {
  const aActive = a.status !== 'completed';
  const bActive = b.status !== 'completed';
  if (aActive !== bActive) return aActive ? -1 : 1;

  if (aActive && bActive) {
    const priorityDiff =
      ACTIVE_STATUS_PRIORITY[b.status] - ACTIVE_STATUS_PRIORITY[a.status];
    if (priorityDiff !== 0) return priorityDiff;
  }

  const roundDiff = (b.roundNumber ?? 1) - (a.roundNumber ?? 1);
  if (roundDiff !== 0) return roundDiff;

  return getFollowUpTimestamp(b) - getFollowUpTimestamp(a);
}

function groupFollowUpsByPatient(items: FollowUp[]): {
  grouped: FollowUp[];
  roundCounts: Map<string, number>;
} {
  const n = items.length;
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const union = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };

  const indexById = new Map<string, number>();
  const indexByIdentity = new Map<string, number>();
  const indexByParentId = new Map<string, number>();

  for (let i = 0; i < n; i += 1) {
    const item = items[i];
    indexById.set(item._id, i);

    const identityKey = getPatientIdentityKey(item);
    const existingIdentityIdx = indexByIdentity.get(identityKey);
    if (existingIdentityIdx !== undefined) {
      union(existingIdentityIdx, i);
    } else {
      indexByIdentity.set(identityKey, i);
    }
  }

  for (let i = 0; i < n; i += 1) {
    const parentId = items[i].parentFollowUpId;
    if (!parentId) continue;

    const targetIdx = indexById.get(parentId);
    if (targetIdx !== undefined) {
      union(targetIdx, i);
    }

    const siblingIdx = indexByParentId.get(parentId);
    if (siblingIdx !== undefined) {
      union(siblingIdx, i);
    } else {
      indexByParentId.set(parentId, i);
    }
  }

  const groups = new Map<number, FollowUp[]>();
  for (let i = 0; i < n; i += 1) {
    const root = find(i);
    const bucket = groups.get(root);
    if (bucket) bucket.push(items[i]);
    else groups.set(root, [items[i]]);
  }

  const grouped: FollowUp[] = [];
  const roundCounts = new Map<string, number>();

  for (const bucket of Array.from(groups.values())) {
    bucket.sort(compareFollowUpsForPrimary);
    const primary = bucket[0];
    grouped.push(primary);
    for (const member of bucket) {
      roundCounts.set(member._id, bucket.length);
    }
  }

  grouped.sort((a, b) => getFollowUpTimestamp(b) - getFollowUpTimestamp(a));
  return { grouped, roundCounts };
}

function isFollowUpOverdue(item: FollowUp): boolean {
  if (!item.dueDate || item.status === 'completed') return false;
  const due = new Date(item.dueDate).getTime();
  return !Number.isNaN(due) && due < Date.now();
}

function getLatestPain(item: FollowUp): number | null {
  if (!item.submissions || item.submissions.length === 0) return null;
  for (let i = item.submissions.length - 1; i >= 0; i -= 1) {
    const level = item.submissions[i]?.painLevel;
    if (typeof level === 'number' && level > 0) return level;
  }
  return null;
}

export default function DashboardPage() {
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');
  const [showAllRounds, setShowAllRounds] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [dentistName, setDentistName] = useState('Dr. Monir');

  useEffect(() => {
    const cached = getDentistDisplayName();
    if (cached) setDentistName(cached);
  }, []);

  const loadData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const [items, healthData, analyticsData] = await Promise.all([
        listFollowUps(),
        getHealth().catch(() => null),
        getAnalyticsSummary().catch(() => null),
      ]);
      setFollowUps(items);
      if (healthData) setHealth(healthData);
      if (analyticsData) setAnalytics(analyticsData);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load follow-ups';
      toast.error(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const { grouped: groupedFollowUps, roundCounts } = useMemo(
    () => groupFollowUpsByPatient(followUps),
    [followUps],
  );

  const visibleSource = showAllRounds ? followUps : groupedFollowUps;

  const stats = useMemo(() => {
    const counts = {
      active: 0,
      overdue: 0,
      pending: 0,
      photos_received: 0,
      needs_retake: 0,
      completed: 0,
    };
    for (const item of visibleSource) {
      if (item.status === 'pending') counts.pending += 1;
      else if (item.status === 'photos_received') counts.photos_received += 1;
      else if (item.status === 'needs_retake') counts.needs_retake += 1;
      else if (item.status === 'completed') counts.completed += 1;
      if (item.status !== 'completed') counts.active += 1;
      if (isFollowUpOverdue(item)) counts.overdue += 1;
    }
    return counts;
  }, [visibleSource]);

  const attentionCases = useMemo(() => {
    const flagged: {
      followUp: FollowUp;
      reasons: { label: string; tone: 'rose' | 'amber' | 'orange' }[];
    }[] = [];

    for (const item of visibleSource) {
      if (item.status === 'completed') continue;
      const reasons: { label: string; tone: 'rose' | 'amber' | 'orange' }[] = [];
      if (isFollowUpOverdue(item)) {
        reasons.push({ label: 'Overdue', tone: 'rose' });
      }
      if (item.status === 'needs_retake') {
        reasons.push({ label: 'Needs Retake', tone: 'amber' });
      }
      const pain = getLatestPain(item);
      if (pain !== null && pain >= 7) {
        reasons.push({ label: `High Pain ${pain}/10`, tone: 'orange' });
      }
      if (reasons.length > 0) {
        flagged.push({ followUp: item, reasons });
      }
    }

    return flagged.slice(0, 6);
  }, [visibleSource]);

  const totalDistribution =
    stats.pending + stats.photos_received + stats.needs_retake + stats.completed;

  const filteredFollowUps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleSource.filter((item) => {
      if (activeTab === 'overdue') {
        if (!isFollowUpOverdue(item)) return false;
      } else if (activeTab !== 'all' && item.status !== activeTab) {
        return false;
      }
      if (!q) return true;
      return (
        item.patientName.toLowerCase().includes(q) ||
        (item.patientPhone || '').toLowerCase().includes(q) ||
        (item.patientEmail || '').toLowerCase().includes(q) ||
        (item.instructions || '').toLowerCase().includes(q)
      );
    });
  }, [visibleSource, activeTab, search]);

  const storageMode = useMemo(() => {
    if (!health) return null;
    const raw = String(health.storageProvider || health.storage || '').toLowerCase();
    if (health.firebaseEnabled === true || raw.includes('firebase')) {
      return 'firebase' as const;
    }
    if (raw.includes('local') || health.firebaseEnabled === false) {
      return 'local' as const;
    }
    return null;
  }, [health]);

  const handleCopyLink = async (item: FollowUp) => {
    const url = buildMagicPortalUrl(item.magicToken, item.magicLink);
    if (!url) {
      toast.error('No magic link available for this follow-up');
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success(`Magic link copied for ${item.patientName}`);
    } catch {
      toast.error('Could not copy link');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Hero Greeting Banner */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="relative mb-6 overflow-hidden rounded-3xl border border-sky-200/70 bg-gradient-to-br from-sky-600 via-sky-600 to-teal-500 p-6 text-white shadow-soft dark:border-sky-800/60 dark:from-sky-900 dark:via-slate-900 dark:to-teal-950 sm:p-7"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-teal-300/20 blur-3xl"
        />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="mb-2.5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-medium text-white backdrop-blur-sm">
                <Sparkles className="h-3 w-3" />
                Command Center
              </span>
              {storageMode === 'firebase' && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-xs font-medium text-emerald-50 ring-1 ring-emerald-300/30">
                  <Cloud className="h-3 w-3" />
                  Firebase Storage Live
                </span>
              )}
              {storageMode === 'local' && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/25 px-2.5 py-0.5 text-xs font-medium text-amber-50 ring-1 ring-amber-300/30">
                  <HardDrive className="h-3 w-3" />
                  Local Dev Storage
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome back, {dentistName}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-sky-50/90">
              Review healing progress, catch overdue or high-pain alerts early, and coordinate
              remote care with your patients from one calm workspace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="border-0 bg-white text-sky-700 shadow-sm hover:bg-sky-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              <Plus className="h-4 w-4" />
              New Follow-Up
            </Button>
            <Link
              href="/messages"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-white/15 px-4 text-sm font-semibold text-white ring-1 ring-white/25 backdrop-blur-sm transition-colors hover:bg-white/25"
            >
              <MessageSquareText className="h-4 w-4" />
              Open Inbox
            </Link>
            <button
              type="button"
              onClick={() => loadData(true)}
              disabled={refreshing}
              title="Refresh dashboard"
              aria-label="Refresh dashboard"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-sm transition-colors hover:bg-white/25 disabled:opacity-60"
            >
              <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} />
            </button>
          </div>
        </div>
      </motion.div>

      {/* Attention Needed Strip */}
      {!loading && attentionCases.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24 }}
          className="mb-6 rounded-2xl border border-rose-200/80 bg-rose-50/60 p-4 dark:border-rose-900/60 dark:bg-rose-950/25"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-100 text-rose-600 dark:bg-rose-900/50 dark:text-rose-300">
                <AlertTriangle className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Attention Needed
                </h2>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  {attentionCases.length} active case{attentionCases.length === 1 ? '' : 's'} flagged for overdue, retake, or high pain (≥ 7/10)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('overdue')}
              className="text-xs font-semibold text-rose-700 hover:underline dark:text-rose-300"
            >
              Filter Overdue →
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3">
            {attentionCases.map(({ followUp, reasons }) => (
              <div
                key={followUp._id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/80 bg-white px-3.5 py-2.5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {followUp.patientName}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {reasons.map((r) => (
                      <span
                        key={r.label}
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                          r.tone === 'rose' &&
                            'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
                          r.tone === 'amber' &&
                            'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
                          r.tone === 'orange' &&
                            'bg-orange-100 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300',
                        )}
                      >
                        {r.label}
                      </span>
                    ))}
                  </div>
                </div>
                <Link
                  href={`/follow-ups/${followUp._id}`}
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-slate-900 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-sky-600 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                >
                  Review
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            ))}
          </div>
        </motion.section>
      )}

      {/* Analytics KPI Strip */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <AnalyticsTile
          label="Response Rate"
          value={analytics ? `${analytics.responseRatePercent}%` : '—'}
          icon={TrendingUp}
          tone="teal"
          loading={loading}
        />
        <AnalyticsTile
          label="Avg Pain Level"
          value={
            analytics && analytics.avgPainLevel !== null && analytics.avgPainLevel !== undefined
              ? `${analytics.avgPainLevel.toFixed(1)}/10`
              : '—'
          }
          icon={BarChart3}
          tone="sky"
          loading={loading}
        />
        <AnalyticsTile
          label="Overdue Alerts"
          value={analytics ? String(analytics.overdueCount) : String(stats.overdue)}
          icon={AlertTriangle}
          tone={(analytics?.overdueCount ?? stats.overdue) > 0 ? 'rose' : 'slate'}
          loading={loading}
          onClick={() => setActiveTab('overdue')}
        />
        <AnalyticsTile
          label="Submissions This Week"
          value={analytics ? String(analytics.submissionsThisWeek) : '—'}
          icon={ImageIcon}
          tone="emerald"
          loading={loading}
        />
        <AnalyticsTile
          label="Active with Login"
          value={analytics ? String(analytics.activeWithLogin) : '—'}
          icon={Lock}
          tone="amber"
          loading={loading}
          className="col-span-2 sm:col-span-1"
        />
      </div>

      {/* Visual Status Distribution Bar */}
      <Card className="mb-6 p-4 dark:bg-slate-900">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Status Distribution
          </p>
          <p className="text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">{totalDistribution}</span> total follow-up
            {totalDistribution === 1 ? '' : 's'}
          </p>
        </div>
        {loading ? (
          <Skeleton className="h-3.5 w-full rounded-full" />
        ) : totalDistribution === 0 ? (
          <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" />
        ) : (
          <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            {[
              { key: 'pending', count: stats.pending, color: 'bg-sky-500', label: 'Pending' },
              {
                key: 'photos_received',
                count: stats.photos_received,
                color: 'bg-teal-500',
                label: 'Photos Received',
              },
              {
                key: 'needs_retake',
                count: stats.needs_retake,
                color: 'bg-amber-500',
                label: 'Needs Retake',
              },
              {
                key: 'completed',
                count: stats.completed,
                color: 'bg-emerald-500',
                label: 'Completed',
              },
            ].map((seg) => {
              if (seg.count === 0) return null;
              const pct = (seg.count / totalDistribution) * 100;
              return (
                <button
                  key={seg.key}
                  type="button"
                  onClick={() => setActiveTab(seg.key as FilterTab)}
                  style={{ width: `${pct}%` }}
                  title={`${seg.label}: ${seg.count} (${Math.round(pct)}%)`}
                  className={cn(
                    'h-full transition-all duration-300 hover:opacity-85',
                    seg.color,
                  )}
                />
              );
            })}
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
          {[
            { key: 'pending', label: 'Pending', count: stats.pending, dot: 'bg-sky-500' },
            {
              key: 'photos_received',
              label: 'Photos Received',
              count: stats.photos_received,
              dot: 'bg-teal-500',
            },
            {
              key: 'needs_retake',
              label: 'Needs Retake',
              count: stats.needs_retake,
              dot: 'bg-amber-500',
            },
            {
              key: 'completed',
              label: 'Completed',
              count: stats.completed,
              dot: 'bg-emerald-500',
            },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setActiveTab(item.key as FilterTab)}
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              <span className={cn('h-2.5 w-2.5 rounded-full', item.dot)} />
              <span>{item.label}</span>
              <span className="font-semibold text-foreground">{item.count}</span>
            </button>
          ))}
        </div>
      </Card>

      {/* Status Stats Row */}
      <div className="mb-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard
          label="Total Active"
          value={stats.active}
          icon={Activity}
          tone="sky"
          loading={loading}
          onClick={() => setActiveTab('all')}
        />
        <StatCard
          label="Pending"
          value={stats.pending}
          icon={Clock}
          tone="slate"
          loading={loading}
          onClick={() => setActiveTab('pending')}
        />
        <StatCard
          label="Photos Received"
          value={stats.photos_received}
          icon={ImageIcon}
          tone="teal"
          loading={loading}
          onClick={() => setActiveTab('photos_received')}
        />
        <StatCard
          label="Needs Retake"
          value={stats.needs_retake}
          icon={AlertCircle}
          tone="amber"
          loading={loading}
          onClick={() => setActiveTab('needs_retake')}
        />
        <StatCard
          label="Completed"
          value={stats.completed}
          icon={CheckCircle2}
          tone="emerald"
          loading={loading}
          onClick={() => setActiveTab('completed')}
          className="col-span-2 sm:col-span-1"
        />
      </div>

      {/* Filter & Search Bar */}
      <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-1 overflow-x-auto rounded-2xl border border-border bg-surface p-1 shadow-sm dark:bg-slate-900">
          {FILTER_TABS.map((tab) => {
            const active = activeTab === tab.key;
            const count =
              tab.key === 'all'
                ? visibleSource.length
                : tab.key === 'overdue'
                  ? stats.overdue
                  : visibleSource.filter((f) => f.status === tab.key).length;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-medium transition-all',
                  active
                    ? tab.key === 'overdue'
                      ? 'bg-rose-600 text-white shadow-sm dark:bg-rose-500 dark:text-white'
                      : 'bg-sky-600 text-white shadow-sm dark:bg-sky-500 dark:text-slate-950'
                    : 'text-muted-foreground hover:bg-surface-muted hover:text-foreground',
                )}
              >
                {tab.label}
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px] font-semibold',
                    active
                      ? 'bg-white/20 text-white dark:bg-slate-950/20 dark:text-slate-950'
                      : tab.key === 'overdue' && count > 0
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
                        : 'bg-surface-muted text-muted-foreground',
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
          <button
            type="button"
            onClick={() => setShowAllRounds((prev) => !prev)}
            aria-pressed={showAllRounds}
            className={cn(
              'inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-medium transition-all',
              showAllRounds
                ? 'border-sky-300 bg-sky-50 text-sky-700 dark:border-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                : 'border-border bg-surface text-muted-foreground hover:bg-surface-muted hover:text-foreground dark:bg-slate-900',
            )}
          >
            <History className="h-3.5 w-3.5" />
            Show all rounds
          </button>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient, phone, email..."
              className="pl-10 dark:bg-slate-900"
            />
          </div>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <Card key={idx} className="p-5 dark:bg-slate-900">
              <div className="mb-4 flex items-center justify-between">
                <Skeleton className="h-5 w-36" />
                <Skeleton className="h-5 w-24 rounded-full" />
              </div>
              <div className="mb-4 flex gap-2">
                <Skeleton className="h-5 w-20 rounded-full" />
                <Skeleton className="h-5 w-24 rounded-full" />
              </div>
              <Skeleton className="mb-5 h-10 w-full" />
              <div className="flex gap-2">
                <Skeleton className="h-9 flex-1" />
                <Skeleton className="h-9 w-9" />
                <Skeleton className="h-9 w-9" />
              </div>
            </Card>
          ))}
        </div>
      ) : filteredFollowUps.length === 0 ? (
        <Card className="flex flex-col items-center justify-center border-dashed px-6 py-16 text-center dark:bg-slate-900">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
            <Cloud className="h-7 w-7" />
          </div>
          <h3 className="text-base font-semibold text-foreground">
            {followUps.length === 0 ? 'No follow-ups yet' : 'No matching follow-ups'}
          </h3>
          <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
            {followUps.length === 0
              ? 'Create your first remote follow-up request or sync a patient from Fiche Patient to get started.'
              : 'Try adjusting your status filter or search query to see more results.'}
          </p>
          {followUps.length === 0 && (
            <Button
              type="button"
              variant="primary"
              className="mt-5"
              onClick={() => setCreateOpen(true)}
            >
              <Plus className="h-4 w-4" />
              New Follow-Up Request
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredFollowUps.map((item, idx) => {
            const latestSub =
              item.submissions && item.submissions.length > 0
                ? item.submissions[item.submissions.length - 1]
                : null;
            const painMeta = latestSub?.painLevel ? getPainMeta(latestSub.painLevel) : null;
            const magicUrl = buildMagicPortalUrl(item.magicToken, item.magicLink);
            const submissionCount = item.submissions?.length || 0;
            const overdue = isFollowUpOverdue(item);
            const hasLogin = Boolean(item.patientAuth?.hasPassword || item.patientAuth?.requireLogin);
            const totalRounds = roundCounts.get(item._id) ?? 1;
            const versionNum = item.roundNumber ?? totalRounds;

            return (
              <motion.div
                key={item._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: Math.min(idx * 0.03, 0.2) }}
              >
                <Card
                  className={cn(
                    'group flex h-full flex-col justify-between p-5 transition-all hover:border-sky-300/80 hover:shadow-soft dark:bg-slate-900 dark:hover:border-sky-700/80',
                    overdue && 'border-rose-200/90 dark:border-rose-900/70',
                  )}
                >
                  <div>
                    {/* Top row */}
                    <div className="mb-3 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <Link
                            href={`/follow-ups/${item._id}`}
                            className="block truncate text-base font-semibold text-foreground transition-colors group-hover:text-sky-600 dark:group-hover:text-sky-400"
                          >
                            {item.patientName}
                          </Link>
                          {hasLogin && (
                            <span
                              title={
                                item.patientAuth?.requireLogin
                                  ? 'Patient login required'
                                  : 'Patient login enabled'
                              }
                              className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-teal-50 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300"
                            >
                              {item.patientAuth?.requireLogin ? (
                                <Lock className="h-3 w-3" />
                              ) : (
                                <KeyRound className="h-3 w-3" />
                              )}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                          <span>Updated {formatRelativeTime(item.updatedAt || item.createdAt)}</span>
                          {totalRounds > 1 && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              <History className="h-2.5 w-2.5" />
                              {showAllRounds
                                ? `Round ${item.roundNumber ?? 1} of ${totalRounds}`
                                : `v${versionNum} · ${totalRounds} rounds`}
                            </span>
                          )}
                        </p>
                      </div>
                      <StatusBadge status={item.status} />
                    </div>

                    {/* Requested angles */}
                    <div className="mb-4 flex flex-wrap gap-1.5">
                      {(item.requestedAngles || []).slice(0, 4).map((angle) => (
                        <span
                          key={angle}
                          className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                        >
                          {getAngleLabel(angle)}
                        </span>
                      ))}
                      {(item.requestedAngles?.length || 0) > 4 && (
                        <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                          +{(item.requestedAngles?.length || 0) - 4}
                        </span>
                      )}
                    </div>

                    {/* Metrics */}
                    <div className="mb-5 flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-muted/40 px-2.5 py-1 text-muted-foreground">
                        <ImageIcon className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                        <span className="font-medium text-foreground">{submissionCount}</span>
                        {submissionCount === 1 ? 'submission' : 'submissions'}
                      </span>

                      {painMeta && (
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-medium',
                            painMeta.bgClass,
                            painMeta.colorClass,
                            painMeta.borderClass,
                          )}
                        >
                          <span>{painMeta.emoji}</span>
                          Pain {painMeta.shortLabel}
                        </span>
                      )}

                      {item.dueDate && (
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-lg border px-2 py-1',
                            overdue
                              ? 'border-rose-200 bg-rose-50 font-medium text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300'
                              : 'border-border bg-surface-muted/40 text-muted-foreground',
                          )}
                        >
                          <Calendar className="h-3 w-3" />
                          {overdue ? 'Overdue · ' : 'Due '}
                          {formatDate(item.dueDate)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Quick actions */}
                  <div className="flex items-center gap-2 border-t border-border/70 pt-3.5">
                    <Link
                      href={`/follow-ups/${item._id}`}
                      className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                    >
                      Open Review
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleCopyLink(item)}
                      title="Copy Magic Link"
                      aria-label="Copy Magic Link"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-muted-foreground transition-colors hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 dark:bg-slate-950/50 dark:hover:border-sky-700 dark:hover:bg-sky-950/60 dark:hover:text-sky-300"
                    >
                      <Copy className="h-4 w-4" />
                    </button>

                    <a
                      href={buildWhatsAppUrl(item.patientPhone, item.patientName, magicUrl)}
                      target="_blank"
                      rel="noreferrer"
                      title="Send via WhatsApp"
                      aria-label="Send via WhatsApp"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-emerald-600 transition-colors hover:border-emerald-300 hover:bg-emerald-50 dark:bg-slate-950/50 dark:text-emerald-400 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/60"
                    >
                      <MessageCircle className="h-4 w-4" />
                    </a>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      <CreateFollowUpModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(created) => {
          setFollowUps((prev) => [created, ...prev]);
          getAnalyticsSummary().then(setAnalytics).catch(() => null);
        }}
      />
    </div>
  );
}

function AnalyticsTile({
  label,
  value,
  icon: Icon,
  tone,
  loading,
  onClick,
  className,
}: {
  label: string;
  value: string;
  icon: React.ElementType;
  tone: 'sky' | 'slate' | 'teal' | 'amber' | 'emerald' | 'rose';
  loading: boolean;
  onClick?: () => void;
  className?: string;
}) {
  const tones = {
    sky: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
    slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    teal: 'bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
  };

  const Comp = onClick ? 'button' : 'div';

  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'flex items-center gap-3 rounded-2xl border border-border/80 bg-white px-3.5 py-3 text-left shadow-sm transition-all dark:bg-slate-900',
        onClick && 'hover:border-rose-300 hover:shadow-soft dark:hover:border-rose-700',
        className,
      )}
    >
      <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', tones[tone])}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        {loading ? (
          <Skeleton className="mb-1 h-5 w-10" />
        ) : (
          <p className="text-lg font-bold leading-none tracking-tight text-foreground">{value}</p>
        )}
        <p className="mt-1 truncate text-[11px] font-medium text-muted-foreground">{label}</p>
      </div>
    </Comp>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  tone,
  loading,
  onClick,
  className,
}: {
  label: string;
  value: number;
  icon: React.ElementType;
  tone: 'sky' | 'slate' | 'teal' | 'amber' | 'emerald';
  loading: boolean;
  onClick: () => void;
  className?: string;
}) {
  const tones = {
    sky: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
    slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    teal: 'bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex items-center gap-3.5 rounded-2xl border border-border bg-white p-4 text-left shadow-card transition-all hover:border-sky-300/80 hover:shadow-soft dark:bg-slate-900 dark:hover:border-sky-700/80',
        className,
      )}
    >
      <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', tones[tone])}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        {loading ? (
          <Skeleton className="mb-1 h-6 w-8" />
        ) : (
          <p className="text-2xl font-bold leading-none tracking-tight text-foreground">{value}</p>
        )}
        <p className="mt-1 truncate text-xs text-muted-foreground">{label}</p>
      </div>
    </button>
  );
}
