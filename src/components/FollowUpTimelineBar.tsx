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
      dot: 'bg-emerald-500',
      card: isCurrent
        ? 'border-emerald-600/60 bg-emerald-50/50 dark:border-emerald-500/50 dark:bg-emerald-950/25'
        : 'border-border bg-surface hover:border-emerald-400/60',
      text: 'text-emerald-700 dark:text-emerald-400',
      icon: CheckCircle2,
      label: 'Completed',
    };
  }
  if (status === 'needs_retake') {
    return {
      dot: 'bg-amber-500',
      card: isCurrent
        ? 'border-amber-600/60 bg-amber-50/50 dark:border-amber-500/50 dark:bg-amber-950/25'
        : 'border-border bg-surface hover:border-amber-400/60',
      text: 'text-amber-700 dark:text-amber-400',
      icon: RotateCcw,
      label: 'Needs Retake',
    };
  }
  if (status === 'photos_received') {
    return {
      dot: 'bg-sky-500',
      card: isCurrent
        ? 'border-sky-600/60 bg-sky-50/50 dark:border-sky-500/50 dark:bg-sky-950/25'
        : 'border-border bg-surface hover:border-sky-400/60',
      text: 'text-sky-700 dark:text-sky-400',
      icon: Camera,
      label: 'Photos Received',
    };
  }
  return {
    dot: 'bg-slate-400',
    card: isCurrent
      ? 'border-teal-600/60 bg-teal-50/50 dark:border-teal-500/50 dark:bg-teal-950/25'
      : 'border-border bg-surface hover:border-teal-400/60',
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
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <GitBranch className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
          <p className="text-xs font-semibold text-foreground">
            Follow-Up Rounds
          </p>
          <span className="text-xs tabular-nums text-muted-foreground">
            ({nodes.length})
          </span>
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
                  'flex min-w-[172px] shrink-0 flex-col justify-between rounded-lg border px-3 py-2.5 transition-colors',
                  tone.card,
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums text-foreground">
                    <span className={cn('h-2 w-2 rounded-full', tone.dot)} />
                    Round {node.roundNumber}
                    <span className="text-[10px] font-normal text-muted-foreground">
                      v{idx + 1}
                    </span>
                  </span>
                  {isCurrent && (
                    <span className="rounded bg-teal-700 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white dark:bg-teal-500 dark:text-slate-950">
                      Current
                    </span>
                  )}
                </div>

                <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                  <span className={cn('inline-flex items-center gap-1 font-medium', tone.text)}>
                    <Icon className="h-3 w-3" strokeWidth={1.75} />
                    {tone.label}
                  </span>
                  <span className="tabular-nums text-muted-foreground">
                    {formatDate(node.dueDate || node.createdAt)}
                  </span>
                </div>

                <div className="mt-1 flex items-center gap-1.5 text-[10px] tabular-nums text-muted-foreground">
                  <span>{node.photoCount} photo{node.photoCount === 1 ? '' : 's'}</span>
                  {node.latestPainLevel !== null && (
                    <>
                      <span>·</span>
                      <span>Pain {node.latestPainLevel}/10</span>
                    </>
                  )}
                </div>
              </Link>

              <div className="flex shrink-0 items-center px-1.5">
                <div className="h-px w-5 bg-border" />
              </div>
            </React.Fragment>
          );
        })}

        {/* Add Next Check-In Node */}
        <button
          type="button"
          onClick={onRequestNext}
          className="flex min-w-[140px] shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border bg-surface-muted/30 px-3 py-2.5 text-center text-muted-foreground transition-colors hover:border-teal-600/60 hover:text-teal-700 dark:hover:border-teal-500/50 dark:hover:text-teal-400"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          <span className="text-xs font-medium">New Round</span>
          <span className="text-[10px] tabular-nums opacity-75">v{nodes.length + 1}</span>
        </button>
      </div>
    </div>
  );
}
