'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  AlertTriangle,
  ExternalLink,
  Lock,
  Mail,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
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
    for (const p of patients) {
      if (p.hasLogin || p.requireLogin) protectedCount += 1;
      if (p.overdueCount > 0) overduePatients += 1;
    }
    return {
      total: patients.length,
      protectedCount,
      overduePatients,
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
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Patients
          </h1>
          <p className="mt-0.5 text-sm tabular-nums text-muted-foreground">
            {loading
              ? 'Loading directory…'
              : `${summary.total} patients · ${summary.protectedCount} login protected${
                  summary.overduePatients > 0 ? ` · ${summary.overduePatients} overdue` : ''
                }`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => loadDirectory(true)}
            loading={refreshing}
          >
            <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
            Refresh
          </Button>
          <Button
            type="button"
            variant="teal"
            onClick={() => {
              setPrefillPatient(null);
              setCreateOpen(true);
            }}
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            New Follow-Up
          </Button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface p-0.5">
          {(
            [
              { key: 'all', label: 'All' },
              { key: 'protected', label: 'Login Protected' },
              { key: 'overdue', label: 'Overdue' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilterMode(tab.key)}
              className={cn(
                'h-8 rounded-md px-3 text-xs font-medium transition-colors',
                filterMode === tab.key
                  ? 'bg-teal-700/10 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.75} />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone, email…"
            className="h-9 pl-9 text-xs"
          />
        </div>
      </div>

      {/* Directory Content */}
      {loading ? (
        <div className="space-y-3 rounded-xl border border-border bg-surface p-5">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="flex items-center gap-4 border-b border-border pb-3 last:border-0 last:pb-0">
              <Skeleton className="h-9 w-9 rounded-lg" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-56" />
              </div>
              <Skeleton className="h-8 w-24 rounded-lg" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface px-6 py-16 text-center">
          <Users className="mb-3 h-7 w-7 text-muted-foreground/60" strokeWidth={1.75} />
          <h3 className="text-sm font-semibold text-foreground">
            {patients.length === 0 ? 'No patients yet' : 'No matching patients'}
          </h3>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            {patients.length === 0
              ? 'Create a follow-up request to add your first patient.'
              : 'Try adjusting your search or filter.'}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-border bg-surface-muted/50 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-5 py-3">Patient</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Access</th>
                  <th className="px-4 py-3">Follow-Ups</th>
                  <th className="px-4 py-3">Latest Pain</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((p, idx) => {
                  const rowKey = p.id || p.key || `${p.patientName}-${idx}`;
                  const isProtected = Boolean(p.hasLogin || p.requireLogin);
                  const painMeta =
                    typeof p.latestPainLevel === 'number' && p.latestPainLevel > 0
                      ? getPainMeta(p.latestPainLevel)
                      : null;

                  return (
                    <tr
                      key={rowKey}
                      className="transition-colors hover:bg-surface-muted/40"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-xs font-semibold text-foreground">
                            {getInitials(p.patientName)}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">
                              {p.patientName}
                            </p>
                            {p.latestUpdatedAt && (
                              <p className="text-xs tabular-nums text-muted-foreground">
                                {formatRelativeTime(p.latestUpdatedAt)}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="space-y-0.5 text-xs">
                          {p.patientPhone ? (
                            <p className="flex items-center gap-1.5 tabular-nums text-foreground">
                              <Phone className="h-3 w-3 text-muted-foreground" strokeWidth={1.75} />
                              {p.patientPhone}
                            </p>
                          ) : (
                            <p className="text-muted-foreground">—</p>
                          )}
                          {p.patientEmail && (
                            <p className="flex items-center gap-1.5 truncate text-muted-foreground">
                              <Mail className="h-3 w-3" strokeWidth={1.75} />
                              {p.patientEmail}
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        {isProtected ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-400">
                            <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Protected
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">Link only</span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-xs tabular-nums text-muted-foreground">
                        <span className="font-medium text-foreground">{p.totalFollowUps}</span> total ·{' '}
                        {p.activeFollowUps} active
                      </td>

                      <td className="px-4 py-3.5">
                        {painMeta ? (
                          <span className={cn('text-xs font-medium tabular-nums', painMeta.colorClass)}>
                            {p.latestPainLevel}/10
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          {p.latestStatus && <StatusBadge status={p.latestStatus} />}
                          {p.overdueCount > 0 && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium tabular-nums text-rose-700 dark:text-rose-400">
                              <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} />
                              {p.overdueCount}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          {p.latestFollowUpId && (
                            <Link
                              href={`/follow-ups/${p.latestFollowUpId}`}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted"
                            >
                              View Case
                              <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                            </Link>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="teal"
                            onClick={() => openNewForPatient(p)}
                          >
                            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                            New
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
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
