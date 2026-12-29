'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  AlertTriangle,
  ExternalLink,
  KeyRound,
  Lock,
  Mail,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/StatusBadge';
import {
  CreateFollowUpModal,
  type InitialFollowUpPatient,
} from '@/components/CreateFollowUpModal';
import { getPatientDirectory } from '@/lib/api';
import type { DirectoryPatient } from '@/lib/types';
import { cn, formatRelativeTime, getPainMeta } from '@/lib/utils';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function PatientsPage() {
  const [patients, setPatients] = useState<DirectoryPatient[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'protected' | 'overdue'>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [prefillPatient, setPrefillPatient] = useState<InitialFollowUpPatient | null>(null);

  const loadDirectory = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const res = await getPatientDirectory();
      setPatients(Array.isArray(res?.patients) ? res.patients : []);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load patient directory';
      toast.error(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDirectory(false);
  }, [loadDirectory]);

  const summary = useMemo(() => {
    let protectedCount = 0;
    let overduePatients = 0;
    let activeCases = 0;
    for (const p of patients) {
      if (p.hasLogin || p.requireLogin) protectedCount += 1;
      if (p.overdueCount > 0) overduePatients += 1;
      activeCases += p.activeFollowUps || 0;
    }
    return {
      total: patients.length,
      protectedCount,
      overduePatients,
      activeCases,
    };
  }, [patients]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients.filter((p) => {
      if (filterMode === 'protected' && !(p.hasLogin || p.requireLogin)) return false;
      if (filterMode === 'overdue' && (p.overdueCount || 0) === 0) return false;
      if (!q) return true;
      return (
        p.patientName.toLowerCase().includes(q) ||
        (p.patientPhone || '').toLowerCase().includes(q) ||
        (p.patientEmail || '').toLowerCase().includes(q) ||
        (p.username || '').toLowerCase().includes(q)
      );
    });
  }, [patients, search, filterMode]);

  const openNewForPatient = (p: DirectoryPatient) => {
    setPrefillPatient({
      patientName: p.patientName,
      patientPhone: p.patientPhone,
      patientEmail: p.patientEmail,
      localPatientId: p.localPatientId,
    });
    setCreateOpen(true);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-sky-200/80 bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300">
            <Users className="h-3 w-3" />
            Patient Directory
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Patients
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Unified view of every patient synced to the cloud, login protection status, and latest follow-up history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => loadDirectory(true)}
            loading={refreshing}
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={() => {
              setPrefillPatient(null);
              setCreateOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            New Follow-Up
          </Button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="flex items-center gap-3 p-4 dark:bg-slate-900">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold leading-none text-foreground">
              {loading ? '—' : summary.total}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Total Patients</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4 dark:bg-slate-900">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold leading-none text-foreground">
              {loading ? '—' : summary.protectedCount}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Login Protected</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4 dark:bg-slate-900">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold leading-none text-foreground">
              {loading ? '—' : summary.activeCases}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Active Follow-Ups</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4 dark:bg-slate-900">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold leading-none text-foreground">
              {loading ? '—' : summary.overduePatients}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">With Overdue Case</p>
          </div>
        </Card>
      </div>

      {/* Filters & Search */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex items-center gap-1 rounded-2xl border border-border bg-white p-1 shadow-sm dark:bg-slate-900">
          {(
            [
              { key: 'all', label: 'All Patients' },
              { key: 'protected', label: 'Protected' },
              { key: 'overdue', label: 'Overdue' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilterMode(tab.key)}
              className={cn(
                'rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors',
                filterMode === tab.key
                  ? tab.key === 'overdue'
                    ? 'bg-rose-600 text-white'
                    : 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                  : 'text-muted-foreground hover:bg-surface-muted hover:text-foreground',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone, email..."
            className="pl-10 dark:bg-slate-900"
          />
        </div>
      </div>

      {/* Directory Content */}
      {loading ? (
        <Card className="space-y-3 p-5 dark:bg-slate-900">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="flex items-center gap-4 border-b border-border/50 pb-3 last:border-0 last:pb-0">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-3 w-64" />
              </div>
              <Skeleton className="h-8 w-28 rounded-lg" />
            </div>
          ))}
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="flex flex-col items-center justify-center border-dashed px-6 py-16 text-center dark:bg-slate-900">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
            <Users className="h-6 w-6" />
          </div>
          <h3 className="text-base font-semibold text-foreground">
            {patients.length === 0 ? 'No patients found yet' : 'No matching patients'}
          </h3>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            {patients.length === 0
              ? 'Create a follow-up request to automatically add a patient to your cloud directory.'
              : 'Try clearing your search query or switching filters.'}
          </p>
        </Card>
      ) : (
        <Card className="overflow-hidden p-0 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-border bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground dark:bg-slate-950/60">
                <tr>
                  <th className="px-5 py-3.5">Patient</th>
                  <th className="px-4 py-3.5">Contact</th>
                  <th className="px-4 py-3.5">Login Status</th>
                  <th className="px-4 py-3.5">Follow-Ups</th>
                  <th className="px-4 py-3.5">Latest Pain</th>
                  <th className="px-4 py-3.5">Alerts</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {filtered.map((p, idx) => {
                  const rowKey = p.id || p.key || `${p.patientName}-${idx}`;
                  const isProtected = Boolean(p.hasLogin || p.requireLogin);
                  const painMeta =
                    typeof p.latestPainLevel === 'number' && p.latestPainLevel > 0
                      ? getPainMeta(p.latestPainLevel)
                      : null;

                  return (
                    <motion.tr
                      key={rowKey}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.16, delay: Math.min(idx * 0.02, 0.2) }}
                      className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-teal-500 text-xs font-bold text-white shadow-sm">
                            {getInitials(p.patientName)}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-foreground">
                              {p.patientName}
                            </p>
                            <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                              {p.latestStatus && <StatusBadge status={p.latestStatus} />}
                              {p.latestUpdatedAt && (
                                <span className="hidden xl:inline">
                                  {formatRelativeTime(p.latestUpdatedAt)}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <div className="space-y-1 text-xs">
                          {p.patientPhone ? (
                            <p className="flex items-center gap-1.5 text-foreground">
                              <Phone className="h-3 w-3 text-muted-foreground" />
                              {p.patientPhone}
                            </p>
                          ) : (
                            <p className="text-muted-foreground">No phone</p>
                          )}
                          {p.patientEmail && (
                            <p className="flex items-center gap-1.5 truncate text-muted-foreground">
                              <Mail className="h-3 w-3" />
                              {p.patientEmail}
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        {isProtected ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-700 dark:border-teal-800/70 dark:bg-teal-950/60 dark:text-teal-300">
                            <Lock className="h-3 w-3" />
                            Protected
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            <ShieldAlert className="h-3 w-3" />
                            No Login
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-semibold text-foreground dark:bg-slate-800">
                            {p.totalFollowUps} total
                          </span>
                          <span className="rounded-lg bg-sky-50 px-2 py-0.5 font-medium text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                            {p.activeFollowUps} active
                          </span>
                          <span className="rounded-lg bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                            {p.completedFollowUps} done
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        {painMeta ? (
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-semibold',
                              painMeta.bgClass,
                              painMeta.colorClass,
                              painMeta.borderClass,
                            )}
                          >
                            <span>{painMeta.emoji}</span>
                            {painMeta.shortLabel}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>

                      <td className="px-4 py-4">
                        {p.overdueCount > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
                            <AlertTriangle className="h-3 w-3" />
                            {p.overdueCount} overdue
                          </span>
                        ) : (
                          <span className="text-xs text-emerald-600 dark:text-emerald-400">
                            On track
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          {p.latestFollowUpId && (
                            <Link
                              href={`/follow-ups/${p.latestFollowUpId}`}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-white px-2.5 text-xs font-semibold text-foreground transition-colors hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 dark:bg-slate-950 dark:hover:border-sky-700 dark:hover:bg-sky-950/50 dark:hover:text-sky-300"
                            >
                              Open Latest Case
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="primary"
                            onClick={() => openNewForPatient(p)}
                          >
                            <Plus className="h-3.5 w-3.5" />
                            New Follow-Up
                          </Button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <CreateFollowUpModal
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setPrefillPatient(null);
        }}
        initialPatient={prefillPatient}
        onCreated={() => {
          loadDirectory(true);
        }}
      />
    </div>
  );
}
