'use client';

import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Columns2, SlidersHorizontal, ImageIcon, Calendar } from 'lucide-react';
import { getMediaUrl } from '@/lib/api';
import {
  getAngleLabel,
  type BaselinePhoto,
  type FollowUpSubmission,
  type SubmissionMedia,
} from '@/lib/types';
import { cn, formatDate } from '@/lib/utils';

interface ComparisonItem {
  id: string;
  angle: string;
  label: string;
  url: string;
  date?: string;
}

interface ComparisonViewerProps {
  baselinePhotos: BaselinePhoto[];
  submissions: FollowUpSubmission[];
}

export function ComparisonViewer({ baselinePhotos, submissions }: ComparisonViewerProps) {
  const baselineItems = useMemo<ComparisonItem[]>(
    () =>
      (baselinePhotos || []).map((p, idx) => ({
        id: p._id || `baseline-${idx}`,
        angle: p.angle || 'general',
        label: p.label || getAngleLabel(p.angle),
        url: getMediaUrl(p.url),
        date: p.capturedAt,
      })),
    [baselinePhotos],
  );

  const remoteItems = useMemo<ComparisonItem[]>(() => {
    const items: ComparisonItem[] = [];
    (submissions || []).forEach((sub, sIdx) => {
      (sub.media || []).forEach((m: SubmissionMedia, mIdx: number) => {
        if (m.kind === 'image') {
          items.push({
            id: m._id || `remote-${sIdx}-${mIdx}`,
            angle: m.angle || 'general',
            label: getAngleLabel(m.angle),
            url: getMediaUrl(m.url),
            date: sub.submittedAt,
          });
        }
      });
    });
    return items;
  }, [submissions]);

  const [mode, setMode] = useState<'side_by_side' | 'slider'>('side_by_side');
  const [selectedLeftId, setSelectedLeftId] = useState<string>(baselineItems[0]?.id || '');
  const [selectedRightId, setSelectedRightId] = useState<string>(
    remoteItems[remoteItems.length - 1]?.id || '',
  );
  const [sliderPos, setSliderPos] = useState(50);
  const draggingRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const leftPhoto =
    baselineItems.find((i) => i.id === selectedLeftId) || baselineItems[0] || null;
  const rightPhoto =
    remoteItems.find((i) => i.id === selectedRightId) ||
    remoteItems[remoteItems.length - 1] ||
    null;

  const updateSliderFromClientX = (clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSliderPos(Math.max(0, Math.min(100, pct)));
  };

  if (baselineItems.length === 0 && remoteItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface-muted/40 px-6 py-12 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
          <ImageIcon className="h-6 w-6" />
        </div>
        <h3 className="text-sm font-semibold text-foreground">No photos available to compare yet</h3>
        <p className="mt-1 max-w-sm text-xs text-muted-foreground">
          Once baseline clinic photos are synced or the patient submits follow-up photos, you can inspect them side-by-side or with an interactive split slider.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Controls bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-border bg-surface-muted/60 p-1">
          <button
            type="button"
            onClick={() => setMode('side_by_side')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all',
              mode === 'side_by_side'
                ? 'bg-surface text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Columns2 className="h-3.5 w-3.5" />
            Side-by-Side
          </button>
          <button
            type="button"
            onClick={() => setMode('slider')}
            disabled={!leftPhoto || !rightPhoto}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all disabled:cursor-not-allowed disabled:opacity-45',
              mode === 'slider'
                ? 'bg-surface text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Split Slider
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          {baselineItems.length > 0 && (
            <label className="flex items-center gap-2 text-muted-foreground">
              <span className="font-medium text-sky-700 dark:text-sky-300">Baseline:</span>
              <select
                value={leftPhoto?.id || ''}
                onChange={(e) => setSelectedLeftId(e.target.value)}
                className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-foreground focus:border-sky-500 focus:outline-none"
              >
                {baselineItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label} {item.date ? `(${formatDate(item.date)})` : ''}
                  </option>
                ))}
              </select>
            </label>
          )}

          {remoteItems.length > 0 && (
            <label className="flex items-center gap-2 text-muted-foreground">
              <span className="font-medium text-teal-700 dark:text-teal-300">Remote:</span>
              <select
                value={rightPhoto?.id || ''}
                onChange={(e) => setSelectedRightId(e.target.value)}
                className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-foreground focus:border-teal-500 focus:outline-none"
              >
                {remoteItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label} {item.date ? `(${formatDate(item.date)})` : ''}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>

      {/* Viewer area */}
      {mode === 'side_by_side' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Left: Baseline */}
          <div className="overflow-hidden rounded-2xl border border-border bg-surface-muted/40">
            <div className="flex items-center justify-between border-b border-border bg-surface px-4 py-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-sky-300">
                <span className="h-2 w-2 rounded-full bg-sky-500" />
                Baseline Clinic Photo
              </span>
              {leftPhoto?.date && (
                <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Calendar className="h-3 w-3" />
                  {formatDate(leftPhoto.date)}
                </span>
              )}
            </div>
            <div className="relative flex aspect-[4/3] items-center justify-center bg-slate-950/5 dark:bg-slate-950/50">
              {leftPhoto ? (
                <img
                  src={leftPhoto.url}
                  alt={leftPhoto.label}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="px-4 text-center text-xs text-muted-foreground">
                  No baseline clinic photo attached
                </div>
              )}
              {leftPhoto && (
                <span className="absolute bottom-2.5 left-2.5 rounded-lg bg-slate-900/70 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                  {leftPhoto.label}
                </span>
              )}
            </div>
          </div>

          {/* Right: Remote */}
          <div className="overflow-hidden rounded-2xl border border-border bg-surface-muted/40">
            <div className="flex items-center justify-between border-b border-border bg-surface px-4 py-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300">
                <span className="h-2 w-2 rounded-full bg-teal-500" />
                Remote Follow-Up Photo
              </span>
              {rightPhoto?.date && (
                <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Calendar className="h-3 w-3" />
                  {formatDate(rightPhoto.date)}
                </span>
              )}
            </div>
            <div className="relative flex aspect-[4/3] items-center justify-center bg-slate-950/5 dark:bg-slate-950/50">
              {rightPhoto ? (
                <img
                  src={rightPhoto.url}
                  alt={rightPhoto.label}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="px-4 text-center text-xs text-muted-foreground">
                  Waiting for patient follow-up photo
                </div>
              )}
              {rightPhoto && (
                <span className="absolute bottom-2.5 left-2.5 rounded-lg bg-slate-900/70 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                  {rightPhoto.label}
                </span>
              )}
            </div>
          </div>
        </div>
      ) : (
        leftPhoto &&
        rightPhoto && (
          <motion.div
            initial={{ opacity: 0.6 }}
            animate={{ opacity: 1 }}
            className="space-y-2"
          >
            <div
              ref={containerRef}
              onPointerDown={(e) => {
                draggingRef.current = true;
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                updateSliderFromClientX(e.clientX);
              }}
              onPointerMove={(e) => {
                if (!draggingRef.current) return;
                updateSliderFromClientX(e.clientX);
              }}
              onPointerUp={() => {
                draggingRef.current = false;
              }}
              onPointerCancel={() => {
                draggingRef.current = false;
              }}
              className="relative aspect-[16/10] w-full cursor-ew-resize select-none overflow-hidden rounded-2xl border border-border bg-slate-950 touch-none"
            >
              {/* Right image (background / full) */}
              <img
                src={rightPhoto.url}
                alt={`Remote: ${rightPhoto.label}`}
                draggable={false}
                className="pointer-events-none absolute inset-0 h-full w-full object-contain"
              />

              {/* Left image (clipped overlay) */}
              <div
                className="pointer-events-none absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
              >
                <img
                  src={leftPhoto.url}
                  alt={`Baseline: ${leftPhoto.label}`}
                  draggable={false}
                  className="h-full w-full object-contain"
                />
              </div>

              {/* Divider handle */}
              <div
                className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-white shadow-[0_0_12px_rgba(0,0,0,0.6)]"
                style={{ left: `${sliderPos}%` }}
              >
                <div className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-sky-600 text-white shadow-lg">
                  <SlidersHorizontal className="h-4 w-4" />
                </div>
              </div>

              {/* Corner labels */}
              <span className="pointer-events-none absolute left-3 top-3 rounded-lg bg-sky-900/75 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
                Baseline · {leftPhoto.label}
              </span>
              <span className="pointer-events-none absolute right-3 top-3 rounded-lg bg-teal-900/75 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
                Remote · {rightPhoto.label}
              </span>
            </div>

            <div className="flex items-center justify-between px-1 text-xs text-muted-foreground">
              <span>Drag the slider to compare Baseline vs Remote photo</span>
              <span className="font-mono">{Math.round(sliderPos)}%</span>
            </div>
          </motion.div>
        )
      )}
    </div>
  );
}
