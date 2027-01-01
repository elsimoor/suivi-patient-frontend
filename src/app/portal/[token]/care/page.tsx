'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  CalendarClock,
  CheckSquare,
  Loader2,
  PhoneCall,
  ShieldCheck,
  Sparkles,
  Square,
} from 'lucide-react';
import { usePortalToken } from '@/components/portal/PortalTokenContext';
import {
  PROCEDURE_TIMELINES,
  detectProcedureFromText,
  getProcedureTimeline,
  type ProcedureId,
} from '@/lib/procedureTimelines';
import { cn, formatDate } from '@/lib/utils';

export default function PortalCarePage() {
  const {
    token,
    portal,
    checklist,
    completedChecklistCount,
    checklistPct,
    togglingItemId,
    handleToggleChecklist,
  } = usePortalToken();

  const portalTitle = (portal as { title?: string } | null)?.title;
  const detectedProcedure = detectProcedureFromText(
    [portalTitle, portal?.instructions].filter(Boolean).join(' '),
  );
  const [selectedProcedure, setSelectedProcedure] = useState<ProcedureId>(
    detectedProcedure ?? 'extraction',
  );
  const [userPickedProcedure, setUserPickedProcedure] = useState(false);

  useEffect(() => {
    if (!userPickedProcedure && detectedProcedure) {
      setSelectedProcedure(detectedProcedure);
    }
  }, [detectedProcedure, userPickedProcedure]);

  if (!portal) return null;

  const base = `/portal/${token}`;
  const timeline = getProcedureTimeline(selectedProcedure);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-surface p-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Care Plan &amp; Checklist
          </h1>
          <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
            {checklistPct}%
          </span>
        </div>
        <p className="mb-3 text-xs text-muted-foreground">
          {checklist.length > 0 && checklistPct === 100
            ? 'Wonderful job keeping up with your recovery care today!'
            : `Check off each recovery step as you complete it today (${completedChecklistCount}/${checklist.length} done). Your progress syncs with your dentist.`}
        </p>

        <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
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

      {portal.instructions && (
        <div className="rounded-2xl border border-border bg-surface-muted/40 p-4">
          <p className="mb-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Dentist Instructions
          </p>
          <p className="text-sm leading-relaxed text-foreground">{portal.instructions}</p>
        </div>
      )}

      {/* Procedure-Specific Recovery Timeline */}
      <section className="rounded-2xl border border-border bg-surface p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
              <CalendarClock className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Recovery Timeline</h2>
              <p className="text-[11px] text-muted-foreground">{timeline.summary}</p>
            </div>
          </div>
          {detectedProcedure === selectedProcedure && (
            <span className="rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[10px] font-medium text-teal-700 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
              Matched to your plan
            </span>
          )}
        </div>

        {/* Compact procedure selector pill bar */}
        <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1">
          {PROCEDURE_TIMELINES.map((proc) => {
            const active = proc.id === selectedProcedure;
            return (
              <button
                key={proc.id}
                type="button"
                onClick={() => {
                  setUserPickedProcedure(true);
                  setSelectedProcedure(proc.id);
                }}
                className={cn(
                  'shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                  active
                    ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950'
                    : 'border-border bg-surface-muted/40 text-muted-foreground hover:border-teal-400 hover:text-foreground',
                )}
              >
                {proc.label}
              </button>
            );
          })}
        </div>

        {/* Phase-by-phase milestones */}
        <ol className="relative space-y-3 border-l border-border pl-4">
          {timeline.milestones.map((m, idx) => (
            <li key={`${timeline.id}-${m.phase}`} className="relative">
              <span
                aria-hidden="true"
                className={cn(
                  'absolute -left-[21px] top-1 flex h-2.5 w-2.5 items-center justify-center rounded-full border border-surface',
                  idx === 0
                    ? 'bg-teal-700 dark:bg-teal-500'
                    : 'bg-border',
                )}
              />
              <div className="rounded-xl border border-border bg-surface-muted/25 px-3.5 py-2.5">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide tabular-nums text-teal-700 dark:text-teal-300">
                    {m.phase}
                  </span>
                  <span className="text-xs font-semibold text-foreground">{m.title}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{m.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {checklist.length > 0 && checklistPct === 100 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex items-center gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 dark:border-emerald-800/80 dark:bg-emerald-950/50"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white">
            <Sparkles className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <div>
            <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
              All Done Today!
            </p>
            <p className="text-xs text-emerald-800/90 dark:text-emerald-300/90">
              You completed every care task on your list. Rest easy and keep healing well.
            </p>
          </div>
        </motion.div>
      )}

      {checklist.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center">
          <CheckSquare
            className="mx-auto mb-2 h-8 w-8 text-muted-foreground/60"
            strokeWidth={1.75}
          />
          <p className="text-sm font-semibold text-foreground">No care tasks assigned yet</p>
          <p className="mt-1 text-xs text-muted-foreground">
            If your dentist adds daily recovery tasks, they will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {checklist.map((item, idx) => {
            const itemId = item._id || item.id || String(idx);
            const busy = togglingItemId === itemId;
            return (
              <button
                key={itemId}
                type="button"
                disabled={busy}
                onClick={() => handleToggleChecklist(item)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-2xl border p-4 text-left transition-colors',
                  item.completed
                    ? 'border-teal-300 bg-teal-50/60 dark:border-teal-800 dark:bg-teal-950/40'
                    : 'border-border bg-surface hover:border-teal-400',
                )}
              >
                {busy ? (
                  <Loader2 className="h-5 w-5 shrink-0 animate-spin text-teal-700 dark:text-teal-400" />
                ) : item.completed ? (
                  <CheckSquare
                    className="h-5 w-5 shrink-0 text-teal-700 dark:text-teal-400"
                    strokeWidth={1.75}
                  />
                ) : (
                  <Square
                    className="h-5 w-5 shrink-0 text-muted-foreground"
                    strokeWidth={1.75}
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      'text-sm font-medium',
                      item.completed
                        ? 'text-teal-900 line-through dark:text-teal-200'
                        : 'text-foreground',
                    )}
                  >
                    {item.label}
                  </p>
                  {item.completed && item.completedAt && (
                    <p className="mt-0.5 text-[10px] text-teal-700/80 dark:text-teal-300/80">
                      Completed {formatDate(item.completedAt, true)}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Calm safety tip box */}
      <div className="rounded-2xl border border-border bg-surface-muted/40 p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface text-teal-700 dark:text-teal-400">
            <PhoneCall className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <div>
            <h2 className="text-xs font-semibold text-foreground">When to Call the Clinic</h2>
            <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-muted-foreground">
              <li>• Pain or swelling that worsens after day 3</li>
              <li>• Bleeding that continues after gentle gauze pressure</li>
              <li>• Fever, chills, or difficulty swallowing or opening your jaw</li>
            </ul>
            <p className="mt-2 flex items-center gap-1 text-[11px] font-medium text-teal-700 dark:text-teal-300">
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
              For non-urgent questions,{' '}
              <Link href={`${base}/messages`} className="underline">
                send a message
              </Link>{' '}
              anytime.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
