'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Columns2,
  Focus,
  ImageIcon,
  Loader2,
  RotateCcw,
  SlidersHorizontal,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getMediaUrl } from '@/lib/api';
import { detectMouthFocus, type MouthFocusResult } from '@/lib/mouthDetector';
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
  const [leftError, setLeftError] = useState(false);
  const [rightError, setRightError] = useState(false);
  const [focusMouth, setFocusMouth] = useState(false);
  const [detectingFocus, setDetectingFocus] = useState(false);
  const [leftFocus, setLeftFocus] = useState<MouthFocusResult | null>(null);
  const [rightFocus, setRightFocus] = useState<MouthFocusResult | null>(null);
  const draggingRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const leftPhoto =
    baselineItems.find((i) => i.id === selectedLeftId) || baselineItems[0] || null;
  const rightPhoto =
    remoteItems.find((i) => i.id === selectedRightId) ||
    remoteItems[remoteItems.length - 1] ||
    null;

  useEffect(() => {
    setLeftError(false);
    setLeftFocus(null);
  }, [leftPhoto?.url]);

  useEffect(() => {
    setRightError(false);
    setRightFocus(null);
  }, [rightPhoto?.url]);

  useEffect(() => {
    if (!focusMouth) return;
    let cancelled = false;
    setDetectingFocus(true);

    Promise.all([
      leftPhoto && !leftError ? detectMouthFocus(leftPhoto.url) : Promise.resolve(null),
      rightPhoto && !rightError ? detectMouthFocus(rightPhoto.url) : Promise.resolve(null),
    ])
      .then(([lf, rf]) => {
        if (cancelled) return;
        setLeftFocus(lf);
        setRightFocus(rf);
      })
      .finally(() => {
        if (!cancelled) setDetectingFocus(false);
      });

    return () => {
      cancelled = true;
    };
  }, [focusMouth, leftPhoto?.url, rightPhoto?.url, leftError, rightError]);

  const getDisplayUrl = (url: string, focus: MouthFocusResult | null): string => {
    if (focusMouth && focus?.croppedDataUrl) {
      return focus.croppedDataUrl;
    }
    return url;
  };

  const getImageStyle = (): React.CSSProperties => ({
    transform: `scale(${zoom})`,
    transformOrigin: 'center center',
  });

  const focusStatusHint = (() => {
    if (!focusMouth || detectingFocus) return null;
    const detectedCount =
      (leftFocus?.croppedDataUrl ? 1 : 0) + (rightFocus?.croppedDataUrl ? 1 : 0);
    if (detectedCount > 0) return null;
    const reasons = [leftFocus?.reason, rightFocus?.reason].filter(Boolean);
    if (reasons.includes('cors_or_load')) {
      return 'Cross-origin image blocked AI mouth crop — use zoom instead.';
    }
    if (reasons.includes('no_face')) {
      return 'No face/mouth landmarks detected in the selected photo(s).';
    }
    return null;
  })();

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

          {/* Smart AI Mouth Focus toggle */}
          <button
            type="button"
            onClick={() => setFocusMouth((v) => !v)}
            className={cn(
              'inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors',
              focusMouth
                ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950'
                : 'border-border bg-surface text-foreground hover:bg-surface-muted',
            )}
            title="Auto-detect and zoom onto the mouth in both photos using MediaPipe"
          >
            {detectingFocus ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
            ) : (
              <Focus className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
            Focus Mouth
          </button>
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
          {focusStatusHint && (
            <span className="text-[11px] text-amber-700 dark:text-amber-400">
              {focusStatusHint}
            </span>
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
            <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-slate-950/5 dark:bg-slate-950/60">
              {leftPhoto && !leftError ? (
                <img
                  src={getDisplayUrl(leftPhoto.url, leftFocus)}
                  alt={leftPhoto.label}
                  onError={() => setLeftError(true)}
                  style={getImageStyle()}
                  className="h-full w-full object-contain transition-transform duration-200"
                />
              ) : leftPhoto && leftError ? (
                <div className="flex flex-col items-center gap-1.5 px-4 text-center text-xs text-muted-foreground">
                  <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" strokeWidth={1.75} />
                  <span>Initial clinic photo could not load</span>
                  <span className="text-[11px] opacity-80">Check that the clinic image URL is accessible online.</span>
                </div>
              ) : (
                <div className="px-4 text-center text-xs text-muted-foreground">
                  No initial clinic photo attached
                </div>
              )}
              {leftPhoto && !leftError && (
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
            <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-slate-950/5 dark:bg-slate-950/60">
              {rightPhoto && !rightError ? (
                <img
                  src={getDisplayUrl(rightPhoto.url, rightFocus)}
                  alt={rightPhoto.label}
                  onError={() => setRightError(true)}
                  style={getImageStyle()}
                  className="h-full w-full object-contain transition-transform duration-200"
                />
              ) : rightPhoto && rightError ? (
                <div className="flex flex-col items-center gap-1.5 px-4 text-center text-xs text-muted-foreground">
                  <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" strokeWidth={1.75} />
                  <span>Patient submission photo could not load</span>
                </div>
              ) : (
                <div className="px-4 text-center text-xs text-muted-foreground">
                  Waiting for patient photo
                </div>
              )}
              {rightPhoto && !rightError && (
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
              {!rightError ? (
                <img
                  src={getDisplayUrl(rightPhoto.url, rightFocus)}
                  alt={`New: ${rightPhoto.label}`}
                  draggable={false}
                  onError={() => setRightError(true)}
                  style={getImageStyle()}
                  className="pointer-events-none absolute inset-0 h-full w-full object-contain transition-transform duration-200"
                />
              ) : (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-slate-900 text-xs text-slate-300">
                  <AlertCircle className="h-5 w-5 text-amber-400" strokeWidth={1.75} />
                  <span>New photo could not load</span>
                </div>
              )}

              {/* Left image (clipped overlay) */}
              <div
                className="pointer-events-none absolute inset-0 overflow-hidden bg-slate-950"
                style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
              >
                {!leftError ? (
                  <img
                    src={getDisplayUrl(leftPhoto.url, leftFocus)}
                    alt={`Initial: ${leftPhoto.label}`}
                    draggable={false}
                    onError={() => setLeftError(true)}
                    style={getImageStyle()}
                    className="h-full w-full object-contain transition-transform duration-200"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-slate-900 px-4 text-center text-xs text-slate-300">
                    <AlertCircle className="h-5 w-5 text-amber-400" strokeWidth={1.75} />
                    <span>Initial clinic photo could not load</span>
                    <span className="text-[11px] text-slate-400">
                      This image URL is unreachable from the browser.
                    </span>
                  </div>
                )}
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
