'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Copy,
  ExternalLink,
  History,
  Image as ImageIcon,
  KeyRound,
  Lock,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/StatusBadge';
import { CreateFollowUpModal } from '@/components/CreateFollowUpModal';
import {
  getAnalyticsSummary,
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

type FilterTab = 'all' | 'urgent' | 'overdue' | FollowUpStatus;

type TriageLevel = 'urgent' | 'review' | 'on_track';

interface TriageMeta {
  level: TriageLevel;
  label: string;
  reasons: string[];
  badgeClass: string;
  dotClass: string;
}

const RED_FLAG_REGEX = /bleeding|fever|swelling|urgent\s*red\s*flag/i;

const FILTER_TABS: { key: FilterTab; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'urgent', label: 'Urgent' },
  { key: 'pending', label: 'Pending' },
  { key: 'photos_received', label: 'Photos Received' },
  { key: 'needs_retake', label: 'Needs Retake' },
  { key: 'completed', label: 'Completed' },
  { key: 'overdue', label: 'Overdue' },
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

function getLatestNote(item: FollowUp): string {
  if (!item.submissions || item.submissions.length === 0) return '';
  for (let i = item.submissions.length - 1; i >= 0; i -= 1) {
    const note = item.submissions[i]?.patientNote;
    if (typeof note === 'string' && note.trim()) return note.trim();
  }
  return '';
}

function hasUnreadPatientMessages(item: FollowUp): boolean {
  return (item.messages || []).some((m) => m.sender === 'patient' && m.read === false);
}

function getTriageMeta(item: FollowUp): TriageMeta {
  const reasons: string[] = [];
  const latestPain = getLatestPain(item);
  const latestNote = getLatestNote(item);
  const redFlagMatch = RED_FLAG_REGEX.test(latestNote);

  if (item.status !== 'completed') {
    if (latestPain !== null && latestPain >= 7) {
      reasons.push(`Pain ${latestPain}/10`);
    }
    if (redFlagMatch) {
      const match = latestNote.match(RED_FLAG_REGEX);
      reasons.push(match ? match[0] : 'Red flag');
    }
    if (reasons.length > 0) {
      return {
        level: 'urgent',
        label: 'Urgent',
        reasons,
        badgeClass:
          'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-300',
        dotClass: 'bg-rose-500',
      };
    }

    if (item.status === 'photos_received') {
      reasons.push('Photos received');
    }
    if (hasUnreadPatientMessages(item)) {
      reasons.push('Unread message');
    }
    if (reasons.length > 0) {
      return {
        level: 'review',
        label: 'Needs Review',
        reasons,
        badgeClass:
          'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/50 dark:text-amber-300',
        dotClass: 'bg-amber-500',
      };
    }
  }

  return {
    level: 'on_track',
    label: 'On Track',
    reasons: [],
    badgeClass:
      'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/50 dark:text-emerald-300',
    dotClass: 'bg-emerald-500',
  };
}

export default function DashboardPage() {
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [, setHealth] = useState<HealthResponse | null>(null);
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [painFilter, setPainFilter] = useState<'all' | 'any' | 'low' | 'moderate' | 'high'>('all');
  const [search, setSearch] = useState('');
  const [showAllRounds, setShowAllRounds] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  // Apply deep-link filters from Analytics (?filter=...&pain=...&allRounds=1)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const filterParam = params.get('filter');
    const painParam = params.get('pain');
    const allRoundsParam = params.get('allRounds');

    if (
      filterParam &&
      ['all', 'urgent', 'overdue', 'pending', 'photos_received', 'needs_retake', 'completed'].includes(
        filterParam,
      )
    ) {
      setActiveTab(filterParam as FilterTab);
    }
    if (painParam && ['any', 'low', 'moderate', 'high'].includes(painParam)) {
      setPainFilter(painParam as 'any' | 'low' | 'moderate' | 'high');
    }
    if (allRoundsParam === '1' || allRoundsParam === 'true') {
      setShowAllRounds(true);
    }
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
      urgent: 0,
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
      if (getTriageMeta(item).level === 'urgent') counts.urgent += 1;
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
        reasons.push({ label: `Pain ${pain}/10`, tone: 'orange' });
      }
      if (reasons.length > 0) {
        flagged.push({ followUp: item, reasons });
      }
    }

    return flagged.slice(0, 6);
  }, [visibleSource]);

  const filteredFollowUps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleSource.filter((item) => {
      if (activeTab === 'urgent') {
        if (getTriageMeta(item).level !== 'urgent') return false;
      } else if (activeTab === 'overdue') {
        if (!isFollowUpOverdue(item)) return false;
      } else if (activeTab !== 'all' && item.status !== activeTab) {
        return false;
      }
      if (painFilter !== 'all') {
        const pain = getLatestPain(item);
        if (pain === null) return false;
        if (painFilter === 'low' && pain > 3) return false;
        if (painFilter === 'moderate' && (pain < 4 || pain > 6)) return false;
        if (painFilter === 'high' && pain < 7) return false;
      }
      if (!q) return true;
      return (
        item.patientName.toLowerCase().includes(q) ||
        (item.patientPhone || '').toLowerCase().includes(q) ||
        (item.patientEmail || '').toLowerCase().includes(q) ||
        (item.instructions || '').toLowerCase().includes(q)
      );
    });
  }, [visibleSource, activeTab, painFilter, search]);

  const handleCopyLink = async (item: FollowUp) => {
    const url = buildMagicPortalUrl(item.magicToken, item.magicLink);
    if (!url) {
      toast.error('No magic link available for this follow-up');
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success(`Link copied for ${item.patientName}`);
    } catch {
      toast.error('Could not copy link');
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Follow-Ups
          </h1>
          <p className="mt-0.5 text-sm tabular-nums text-muted-foreground">
            {loading
              ? 'Loading follow-ups…'
              : `${stats.active} active · ${stats.photos_received} ready for review${
                  analytics ? ` · ${analytics.responseRatePercent}% response rate` : ''
                }`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => loadData(true)}
            disabled={refreshing}
            aria-label="Refresh follow-ups"
          >
            <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} strokeWidth={1.75} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
          <Button type="button" variant="teal" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            New Follow-Up
          </Button>
        </div>
      </div>

      {/* Status Pipeline Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <PipelineCard
          label="Pending"
          count={stats.pending}
          active={activeTab === 'pending'}
          dotClass="bg-slate-400"
          loading={loading}
          onClick={() => setActiveTab((prev) => (prev === 'pending' ? 'all' : 'pending'))}
        />
        <PipelineCard
          label="Photos Received"
          count={stats.photos_received}
          active={activeTab === 'photos_received'}
          dotClass="bg-sky-500"
          loading={loading}
          onClick={() =>
            setActiveTab((prev) => (prev === 'photos_received' ? 'all' : 'photos_received'))
          }
        />
        <PipelineCard
          label="Needs Retake"
          count={stats.needs_retake}
          active={activeTab === 'needs_retake'}
          dotClass="bg-amber-500"
          loading={loading}
          onClick={() =>
            setActiveTab((prev) => (prev === 'needs_retake' ? 'all' : 'needs_retake'))
          }
        />
        <PipelineCard
          label="Completed"
          count={stats.completed}
          active={activeTab === 'completed'}
          dotClass="bg-emerald-500"
          loading={loading}
          onClick={() =>
            setActiveTab((prev) => (prev === 'completed' ? 'all' : 'completed'))
          }
        />
      </div>

      {/* Attention Needed Alert Bar */}
      {!loading && attentionCases.length > 0 && (
        <section className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 dark:border-amber-900/60 dark:bg-amber-950/20">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" strokeWidth={1.75} />
              <h2 className="text-xs font-semibold text-foreground">
                Requires Attention ({attentionCases.length})
              </h2>
            </div>
            {stats.overdue > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab('overdue')}
                className="text-xs font-medium text-rose-700 hover:underline dark:text-rose-400"
              >
                View {stats.overdue} overdue
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
            {attentionCases.map(({ followUp, reasons }) => (
              <div
                key={followUp._id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    {followUp.patientName}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {reasons.map((r) => (
                      <span
                        key={r.label}
                        className={cn(
                          'text-[11px] font-medium tabular-nums',
                          r.tone === 'rose' && 'text-rose-700 dark:text-rose-400',
                          r.tone === 'amber' && 'text-amber-700 dark:text-amber-400',
                          r.tone === 'orange' && 'text-orange-700 dark:text-orange-400',
                        )}
                      >
                        {r.label}
                      </span>
                    ))}
                  </div>
                </div>
                <Link
                  href={`/follow-ups/${followUp._id}`}
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted"
                >
                  Review
                  <ArrowRight className="h-3 w-3" strokeWidth={1.75} />
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Filter Tabs, Grouping Toggle & Search */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-1 overflow-x-auto border-b border-border pb-px lg:border-b-0 lg:pb-0">
          {FILTER_TABS.map((tab) => {
            const active = activeTab === tab.key;
            const count =
              tab.key === 'all'
                ? visibleSource.length
                : tab.key === 'urgent'
                  ? stats.urgent
                  : tab.key === 'overdue'
                    ? stats.overdue
                    : visibleSource.filter((f) => f.status === tab.key).length;
            const isUrgent = tab.key === 'urgent';
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-medium transition-colors',
                  active
                    ? isUrgent
                      ? 'bg-rose-500/10 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                      : 'bg-teal-700/10 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300'
                    : isUrgent && count > 0
                      ? 'text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40'
                      : 'text-muted-foreground hover:bg-surface-muted hover:text-foreground',
                )}
              >
                {isUrgent && (
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      count > 0 ? 'bg-rose-500' : 'bg-rose-300 dark:bg-rose-800',
                    )}
                  />
                )}
                {tab.label}
                <span className="tabular-nums text-[11px] opacity-75">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
          {painFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setPainFilter('all')}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
              title="Clear pain filter"
            >
              Pain:{' '}
              {painFilter === 'any'
                ? 'Rated'
                : painFilter === 'low'
                  ? 'Low (0–3)'
                  : painFilter === 'moderate'
                    ? 'Moderate (4–6)'
                    : 'High (7–10)'}
              <span aria-hidden="true" className="ml-0.5 text-sm leading-none">
                ×
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowAllRounds((prev) => !prev)}
            aria-pressed={showAllRounds}
            className={cn(
              'inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-xs font-medium transition-colors',
              showAllRounds
                ? 'border-teal-600/50 bg-teal-700/10 text-teal-800 dark:border-teal-500/50 dark:bg-teal-500/15 dark:text-teal-300'
                : 'border-border bg-surface text-muted-foreground hover:bg-surface-muted hover:text-foreground',
            )}
          >
            <History className="h-3.5 w-3.5" strokeWidth={1.75} />
            Show all rounds
          </button>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.75} />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient…"
              className="h-9 pl-9 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Follow-Ups Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div key={idx} className="rounded-xl border border-border bg-surface p-5">
              <div className="mb-4 flex items-center justify-between">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-5 w-24 rounded-full" />
              </div>
              <Skeleton className="mb-4 h-4 w-48" />
              <div className="flex gap-2 border-t border-border pt-3.5">
                <Skeleton className="h-9 flex-1" />
                <Skeleton className="h-9 w-9" />
                <Skeleton className="h-9 w-9" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredFollowUps.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface px-6 py-16 text-center">
          <ImageIcon className="mb-3 h-7 w-7 text-muted-foreground/60" strokeWidth={1.75} />
          <h3 className="text-sm font-semibold text-foreground">
            {followUps.length === 0 ? 'No follow-ups yet' : 'No matching follow-ups'}
          </h3>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            {followUps.length === 0
              ? 'Create your first follow-up request to start collecting remote patient photos.'
              : 'Try changing the status filter or search query.'}
          </p>
          {followUps.length === 0 && (
            <Button
              type="button"
              variant="teal"
              className="mt-5"
              onClick={() => setCreateOpen(true)}
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} />
              New Follow-Up
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredFollowUps.map((item) => {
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
            const triage = getTriageMeta(item);

            return (
              <div
                key={item._id}
                className={cn(
                  'flex h-full flex-col justify-between rounded-xl border bg-surface p-5 transition-colors hover:border-slate-300 dark:hover:border-slate-600',
                  triage.level === 'urgent'
                    ? 'border-rose-300 dark:border-rose-900/70'
                    : overdue
                      ? 'border-rose-300 dark:border-rose-900/70'
                      : 'border-border',
                )}
              >
                <div>
                  {/* Top row */}
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/follow-ups/${item._id}`}
                          className="truncate text-[15px] font-semibold text-foreground transition-colors hover:text-teal-700 dark:hover:text-teal-400"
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
                            className="text-muted-foreground"
                          >
                            {item.patientAuth?.requireLogin ? (
                              <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                            ) : (
                              <KeyRound className="h-3.5 w-3.5" strokeWidth={1.75} />
                            )}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs tabular-nums text-muted-foreground">
                        <span>{formatRelativeTime(item.updatedAt || item.createdAt)}</span>
                        {totalRounds > 1 && (
                          <>
                            <span>·</span>
                            <span>
                              {showAllRounds
                                ? `Round ${item.roundNumber ?? 1}/${totalRounds}`
                                : `v${versionNum} (${totalRounds} rounds)`}
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>

                  {/* Smart Priority Triage Badge */}
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium tabular-nums',
                        triage.badgeClass,
                      )}
                      title={
                        triage.reasons.length > 0
                          ? triage.reasons.join(' · ')
                          : 'No urgent flags or unread items'
                      }
                    >
                      <span className={cn('h-1.5 w-1.5 rounded-full', triage.dotClass)} />
                      {triage.label}
                    </span>
                    {triage.level === 'urgent' && triage.reasons.length > 0 && (
                      <span className="truncate text-[11px] font-medium text-rose-700 dark:text-rose-400">
                        {triage.reasons.join(' · ')}
                      </span>
                    )}
                  </div>

                  {/* Requested angles */}
                  <p className="mb-4 truncate text-xs text-muted-foreground">
                    {(item.requestedAngles || []).map(getAngleLabel).join(' · ') || 'General review'}
                  </p>

                  {/* Key clinical metadata */}
                  <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs tabular-nums">
                    <span className="inline-flex items-center gap-1 text-muted-foreground">
                      <ImageIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span className="font-medium text-foreground">{submissionCount}</span>
                      {submissionCount === 1 ? 'submission' : 'submissions'}
                    </span>

                    {painMeta && (
                      <span className={cn('font-medium', painMeta.colorClass)}>
                        Pain {latestSub?.painLevel}/10
                      </span>
                    )}

                    {item.dueDate && (
                      <span
                        className={cn(
                          'inline-flex items-center gap-1',
                          overdue
                            ? 'font-medium text-rose-700 dark:text-rose-400'
                            : 'text-muted-foreground',
                        )}
                      >
                        <Calendar className="h-3.5 w-3.5" strokeWidth={1.75} />
                        {overdue ? 'Overdue ' : 'Due '}
                        {formatDate(item.dueDate)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Quick actions */}
                <div className="flex items-center gap-2 border-t border-border pt-3.5">
                  <Link
                    href={`/follow-ups/${item._id}`}
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3 text-xs font-medium text-white transition-colors hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
                  >
                    Open Review
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </Link>

                  <button
                    type="button"
                    onClick={() => handleCopyLink(item)}
                    title="Copy Magic Link"
                    aria-label="Copy Magic Link"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground"
                  >
                    <Copy className="h-4 w-4" strokeWidth={1.75} />
                  </button>

                  <a
                    href={buildWhatsAppUrl(item.patientPhone, item.patientName, magicUrl)}
                    target="_blank"
                    rel="noreferrer"
                    title="Send via WhatsApp"
                    aria-label="Send via WhatsApp"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-emerald-700 transition-colors hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                  >
                    <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
                  </a>
                </div>
              </div>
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

function PipelineCard({
  label,
  count,
  active,
  dotClass,
  loading,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  dotClass: string;
  loading: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex flex-col justify-between rounded-xl border bg-surface p-4 text-left transition-colors',
        active
          ? 'border-teal-600 ring-1 ring-teal-600/20 dark:border-teal-500 dark:ring-teal-500/20'
          : 'border-border hover:border-slate-300 dark:hover:border-slate-600',
      )}
    >
      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <span className={cn('h-2 w-2 rounded-full', dotClass)} />
        <span>{label}</span>
      </div>
      <div className="mt-2.5">
        {loading ? (
          <Skeleton className="h-7 w-10" />
        ) : (
          <p className="text-2xl font-semibold tabular-nums tracking-tight text-foreground">
            {count}
          </p>
        )}
      </div>
    </button>
  );
}
