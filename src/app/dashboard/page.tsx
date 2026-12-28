'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  Cloud,
  Copy,
  ExternalLink,
  HardDrive,
  Image as ImageIcon,
  KeyRound,
  Lock,
  MessageCircle,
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
import { getAnalyticsSummary, getHealth, listFollowUps } from '@/lib/api';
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

function isFollowUpOverdue(item: FollowUp): boolean {
  if (!item.dueDate || item.status === 'completed') return false;
  const due = new Date(item.dueDate).getTime();
  return !Number.isNaN(due) && due < Date.now();
}

export default function DashboardPage() {
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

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

  const stats = useMemo(() => {
    const counts = {
      active: 0,
      overdue: 0,
      pending: 0,
      photos_received: 0,
      needs_retake: 0,
      completed: 0,
    };
    for (const item of followUps) {
      if (item.status === 'pending') counts.pending += 1;
      else if (item.status === 'photos_received') counts.photos_received += 1;
      else if (item.status === 'needs_retake') counts.needs_retake += 1;
      else if (item.status === 'completed') counts.completed += 1;
      if (item.status !== 'completed') counts.active += 1;
      if (isFollowUpOverdue(item)) counts.overdue += 1;
    }
    return counts;
  }, [followUps]);

  const filteredFollowUps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return followUps.filter((item) => {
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
  }, [followUps, activeTab, search]);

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
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200/80 bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-700 dark:border-teal-800/70 dark:bg-teal-950/60 dark:text-teal-300">
              <Sparkles className="h-3 w-3" />
              Dentist Review Portal
            </span>
            {storageMode === 'firebase' && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/80 bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300">
                <Cloud className="h-3 w-3" />
                Firebase Storage
              </span>
            )}
            {storageMode === 'local' && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300">
                <HardDrive className="h-3 w-3" />
                Local Dev Fallback
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Remote Follow-Ups
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Monitor patient healing, review submitted photos & videos, manage recovery checklists, and message patients directly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/portal/login"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 text-sm font-medium text-foreground transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 dark:hover:border-teal-700 dark:hover:bg-teal-950/50 dark:hover:text-teal-300"
          >
            <KeyRound className="h-4 w-4" />
            Patient Login
          </Link>
          <Button
            type="button"
            variant="outline"
            onClick={() => loadData(true)}
            loading={refreshing}
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={() => setCreateOpen(true)}
          >
            <Plus className="h-4 w-4" />
            New Follow-Up Request
          </Button>
        </div>
      </div>

      {/* Analytics Strip */}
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
        <div className="flex items-center gap-1 overflow-x-auto rounded-2xl border border-border bg-surface p-1 shadow-sm">
          {FILTER_TABS.map((tab) => {
            const active = activeTab === tab.key;
            const count =
              tab.key === 'all'
                ? followUps.length
                : tab.key === 'overdue'
                  ? stats.overdue
                  : followUps.filter((f) => f.status === tab.key).length;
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

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patient, phone, email..."
            className="pl-10"
          />
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <Card key={idx} className="p-5">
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
        <Card className="flex flex-col items-center justify-center border-dashed px-6 py-16 text-center">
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

            return (
              <motion.div
                key={item._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: Math.min(idx * 0.03, 0.2) }}
              >
                <Card
                  className={cn(
                    'group flex h-full flex-col justify-between p-5 transition-all hover:border-sky-300/80 hover:shadow-soft dark:hover:border-sky-700/80',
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
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Updated {formatRelativeTime(item.updatedAt || item.createdAt)}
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
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-muted-foreground transition-colors hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 dark:hover:border-sky-700 dark:hover:bg-sky-950/60 dark:hover:text-sky-300"
                    >
                      <Copy className="h-4 w-4" />
                    </button>

                    <a
                      href={buildWhatsAppUrl(item.patientPhone, item.patientName, magicUrl)}
                      target="_blank"
                      rel="noreferrer"
                      title="Send via WhatsApp"
                      aria-label="Send via WhatsApp"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-emerald-600 transition-colors hover:border-emerald-300 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/60"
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
        'flex items-center gap-3 rounded-2xl border border-border/80 bg-gradient-to-br from-surface to-surface-muted/40 px-3.5 py-3 text-left shadow-sm transition-all',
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
        'flex items-center gap-3.5 rounded-2xl border border-border bg-surface p-4 text-left shadow-card transition-all hover:border-sky-300/80 hover:shadow-soft dark:hover:border-sky-700/80',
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
