'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Calendar, Columns2, ImageIcon, SlidersHorizontal, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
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
  const [zoom, setZoom] = useState(1);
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

  const handleZoomOut = () => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))));
  const handleZoomIn = () => setZoom((z) => Math.min(3, Number((z + 0.5).toFixed(1))));
  const handleResetZoom = () => setZoom(1);

  if (baselineItems.length === 0 && remoteItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface-muted/30 px-6 py-12 text-center">
        <ImageIcon className="mb-2.5 h-6 w-6 text-muted-foreground/70" strokeWidth={1.75} />
        <h3 className="text-sm font-medium text-foreground">No photos to compare yet</h3>
        <p className="mt-1 max-w-sm text-xs text-muted-foreground">
          Baseline clinic photos and new patient submissions will appear here for side-by-side review.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Controls bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-border bg-surface-muted/60 p-0.5">
            <button
              type="button"
              onClick={() => setMode('side_by_side')}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors',
                mode === 'side_by_side'
                  ? 'bg-surface text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Columns2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              Side-by-Side
            </button>
            <button
              type="button"
              onClick={() => setMode('slider')}
              disabled={!leftPhoto || !rightPhoto}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45',
                mode === 'slider'
                  ? 'bg-surface text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
              Split Slider
            </button>
          </div>

          {/* Zoom controls */}
          <div className="inline-flex items-center gap-0.5 rounded-lg border border-border bg-surface p-0.5">
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoom <= 1}
              aria-label="Zoom out"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground disabled:opacity-40"
            >
              <ZoomOut className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
            <span className="min-w-[42px] text-center text-xs font-medium tabular-nums text-foreground">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={zoom >= 3}
              aria-label="Zoom in"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground disabled:opacity-40"
            >
              <ZoomIn className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
            {zoom > 1 && (
              <button
                type="button"
                onClick={handleResetZoom}
                aria-label="Reset zoom"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          {baselineItems.length > 0 && (
            <label className="flex items-center gap-2 text-muted-foreground">
              <span className="font-medium text-foreground">Initial:</span>
              <select
                value={leftPhoto?.id || ''}
                onChange={(e) => setSelectedLeftId(e.target.value)}
                className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground focus:border-teal-600 focus:outline-none"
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
              <span className="font-medium text-teal-700 dark:text-teal-400">New:</span>
              <select
                value={rightPhoto?.id || ''}
                onChange={(e) => setSelectedRightId(e.target.value)}
                className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground focus:border-teal-600 focus:outline-none"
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
          <div className="overflow-hidden rounded-xl border border-border bg-surface">
            <div className="flex items-center justify-between border-b border-border bg-surface-muted/40 px-3.5 py-2">
              <span className="text-xs font-medium text-foreground">
                Initial Clinic Photo
              </span>
              {leftPhoto?.date && (
                <span className="inline-flex items-center gap-1 text-[11px] tabular-nums text-muted-foreground">
                  <Calendar className="h-3 w-3" strokeWidth={1.75} />
                  {formatDate(leftPhoto.date)}
                </span>
              )}
            </div>
            <div className="relative flex aspect-[4/3] items-center justify-center overflow-auto bg-slate-950/5 dark:bg-slate-950/60">
              {leftPhoto ? (
                <img
                  src={leftPhoto.url}
                  alt={leftPhoto.label}
                  style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
                  className="h-full w-full object-contain transition-transform duration-150"
                />
              ) : (
                <div className="px-4 text-center text-xs text-muted-foreground">
                  No initial clinic photo attached
                </div>
              )}
              {leftPhoto && (
                <span className="absolute bottom-2.5 left-2.5 rounded-md bg-slate-900/75 px-2 py-0.5 text-[11px] font-medium text-white">
                  {leftPhoto.label}
                </span>
              )}
            </div>
          </div>

          {/* Right: Remote */}
          <div className="overflow-hidden rounded-xl border border-border bg-surface">
            <div className="flex items-center justify-between border-b border-border bg-surface-muted/40 px-3.5 py-2">
              <span className="text-xs font-medium text-teal-700 dark:text-teal-400">
                Patient Submission
              </span>
              {rightPhoto?.date && (
                <span className="inline-flex items-center gap-1 text-[11px] tabular-nums text-muted-foreground">
                  <Calendar className="h-3 w-3" strokeWidth={1.75} />
                  {formatDate(rightPhoto.date)}
                </span>
              )}
            </div>
            <div className="relative flex aspect-[4/3] items-center justify-center overflow-auto bg-slate-950/5 dark:bg-slate-950/60">
              {rightPhoto ? (
                <img
                  src={rightPhoto.url}
                  alt={rightPhoto.label}
                  style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
                  className="h-full w-full object-contain transition-transform duration-150"
                />
              ) : (
                <div className="px-4 text-center text-xs text-muted-foreground">
                  Waiting for patient photo
                </div>
              )}
              {rightPhoto && (
                <span className="absolute bottom-2.5 left-2.5 rounded-md bg-slate-900/75 px-2 py-0.5 text-[11px] font-medium text-white">
                  {rightPhoto.label}
                </span>
              )}
            </div>
          </div>
        </div>
      ) : (
        leftPhoto &&
        rightPhoto && (
          <div className="space-y-2">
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
              className="relative aspect-[16/10] w-full cursor-ew-resize select-none overflow-hidden rounded-xl border border-border bg-slate-950 touch-none"
            >
              {/* Right image (background / full) */}
              <img
                src={rightPhoto.url}
                alt={`New: ${rightPhoto.label}`}
                draggable={false}
                style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
                className="pointer-events-none absolute inset-0 h-full w-full object-contain transition-transform duration-150"
              />

              {/* Left image (clipped overlay) */}
              <div
                className="pointer-events-none absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
              >
                <img
                  src={leftPhoto.url}
                  alt={`Initial: ${leftPhoto.label}`}
                  draggable={false}
                  style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
                  className="h-full w-full object-contain transition-transform duration-150"
                />
              </div>

              {/* Divider handle */}
              <div
                className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-white"
                style={{ left: `${sliderPos}%` }}
              >
                <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-teal-700 text-white shadow-md">
                  <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
                </div>
              </div>

              {/* Corner labels */}
              <span className="pointer-events-none absolute left-3 top-3 rounded-md bg-slate-900/80 px-2 py-0.5 text-[11px] font-medium text-white">
                Initial · {leftPhoto.label}
              </span>
              <span className="pointer-events-none absolute right-3 top-3 rounded-md bg-teal-900/85 px-2 py-0.5 text-[11px] font-medium text-white">
                New · {rightPhoto.label}
              </span>
            </div>

            <div className="flex items-center justify-between px-1 text-xs text-muted-foreground">
              <span>Drag to compare initial vs. new submission</span>
              <span className="tabular-nums font-medium">{Math.round(sliderPos)}%</span>
            </div>
          </div>
        )
      )}
    </div>
  );
}
