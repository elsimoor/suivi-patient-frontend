'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Camera,
  CheckCircle2,
  Clock,
  GitBranch,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { getFollowUpTimeline } from '@/lib/api';
import type { FollowUpStatus, TimelineNode } from '@/lib/types';
import { cn, formatDate } from '@/lib/utils';

interface FollowUpTimelineBarProps {
  followUpId: string;
  onRequestNext: () => void;
}

function getNodeTone(status: FollowUpStatus, isCurrent: boolean) {
  if (status === 'completed') {
    return {
      dot: 'bg-emerald-500 border-emerald-300 dark:border-emerald-400',
      card: isCurrent
        ? 'border-emerald-500 bg-emerald-500/10 ring-2 ring-emerald-500/20'
        : 'border-emerald-200 dark:border-emerald-900/60 bg-surface hover:border-emerald-400',
      text: 'text-emerald-700 dark:text-emerald-300',
      icon: CheckCircle2,
      label: 'Completed',
    };
  }
  if (status === 'needs_retake') {
    return {
      dot: 'bg-amber-500 border-amber-300 dark:border-amber-400',
      card: isCurrent
        ? 'border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/20'
        : 'border-amber-200 dark:border-amber-900/60 bg-surface hover:border-amber-400',
      text: 'text-amber-700 dark:text-amber-300',
      icon: RotateCcw,
      label: 'Retake',
    };
  }
  if (status === 'photos_received') {
    return {
      dot: 'bg-sky-500 border-sky-300 dark:border-sky-400',
      card: isCurrent
        ? 'border-sky-500 bg-sky-500/10 ring-2 ring-sky-500/20'
        : 'border-sky-200 dark:border-sky-900/60 bg-surface hover:border-sky-400',
      text: 'text-sky-700 dark:text-sky-300',
      icon: Camera,
      label: 'Received',
    };
  }
  return {
    dot: 'bg-slate-400 border-slate-300 dark:border-slate-500',
    card: isCurrent
      ? 'border-teal-500 bg-teal-500/10 ring-2 ring-teal-500/20'
      : 'border-border bg-surface hover:border-sky-400',
    text: 'text-muted-foreground',
    icon: Clock,
    label: 'Pending',
  };
}

export function FollowUpTimelineBar({
  followUpId,
  onRequestNext,
}: FollowUpTimelineBarProps) {
  const [nodes, setNodes] = useState<TimelineNode[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getFollowUpTimeline(followUpId)
      .then((res) => {
        if (active) setNodes(res.nodes || []);
      })
      .catch(() => {
        if (active) setNodes([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [followUpId]);

  if (loading && nodes.length === 0) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-border bg-surface/90 p-4 shadow-sm backdrop-blur-sm">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
            <GitBranch className="h-3.5 w-3.5" />
          </span>
          <div>
            <p className="text-xs font-bold text-foreground">
              Follow-Up History &amp; Versions
            </p>
            <p className="text-[11px] text-muted-foreground">
              {nodes.length} {nodes.length === 1 ? 'round' : 'rounds'} recorded — click any node to view
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-stretch gap-0 overflow-x-auto pb-1">
        {nodes.map((node, idx) => {
          const isCurrent = node._id === followUpId;
          const tone = getNodeTone(node.status, isCurrent);
          const Icon = tone.icon;

          return (
            <React.Fragment key={node._id}>
              <Link
                href={`/follow-ups/${node._id}`}
                className={cn(
                  'group relative flex min-w-[175px] shrink-0 flex-col justify-between rounded-xl border px-3.5 py-2.5 transition-all',
                  tone.card,
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-foreground">
                    <span className={cn('h-2.5 w-2.5 rounded-full border-2', tone.dot)} />
                    Round {node.roundNumber}
                    <span className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                      v{idx + 1}
                    </span>
                  </span>
                  {isCurrent && (
                    <span className="rounded-full bg-teal-600 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
                      Now
                    </span>
                  )}
                </div>

                <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                  <span className={cn('inline-flex items-center gap-1 font-semibold', tone.text)}>
                    <Icon className="h-3 w-3" />
                    {tone.label}
                  </span>
                  <span className="text-muted-foreground">
                    {formatDate(node.dueDate || node.createdAt)}
                  </span>
                </div>

                <div className="mt-1.5 flex items-center gap-2 text-[10px] text-muted-foreground">
                  <span>{node.photoCount} photo{node.photoCount === 1 ? '' : 's'}</span>
                  {node.latestPainLevel !== null && (
                    <>
                      <span>·</span>
                      <span>Pain {node.latestPainLevel}/10</span>
                    </>
                  )}
                </div>
              </Link>

              {/* Connecting line between nodes */}
              <div className="flex shrink-0 items-center px-1.5">
                <div className="h-0.5 w-6 rounded-full bg-gradient-to-r from-sky-400/70 to-teal-400/70" />
              </div>
            </React.Fragment>
          );
        })}

        {/* Add Next Check-In Node */}
        <button
          type="button"
          onClick={onRequestNext}
          className="flex min-w-[148px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-teal-400/60 bg-teal-50/40 px-3.5 py-2.5 text-center text-teal-700 transition-all hover:border-teal-500 hover:bg-teal-50 dark:border-teal-700/70 dark:bg-teal-950/20 dark:text-teal-300 dark:hover:bg-teal-950/40"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-teal-500/15">
            <Plus className="h-4 w-4" />
          </span>
          <span className="text-[11px] font-bold">New Check-In</span>
          <span className="text-[10px] opacity-80">Add v{nodes.length + 1}</span>
        </button>
      </div>
    </div>
  );
}
