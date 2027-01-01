'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Contrast,
  Download,
  Focus,
  Loader2,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Sun,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { detectMouthFocus } from '@/lib/mouthDetector';
import { cn } from '@/lib/utils';

interface DentalPhotoLightboxProps {
  open: boolean;
  url: string;
  label: string;
  onClose: () => void;
  onRequestRetake?: () => void;
}

export function DentalPhotoLightbox({
  open,
  url,
  label,
  onClose,
  onRequestRetake,
}: DentalPhotoLightboxProps) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [invert, setInvert] = useState(false);

  const [focusMouth, setFocusMouth] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [croppedUrl, setCroppedUrl] = useState<string | null>(null);
  const [focusMessage, setFocusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setZoom(1);
    setRotation(0);
    setBrightness(100);
    setContrast(100);
    setInvert(false);
    setFocusMouth(false);
    setCroppedUrl(null);
    setFocusMessage(null);
  }, [open, url]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !focusMouth || !url) return;
    let cancelled = false;
    setDetecting(true);
    setFocusMessage(null);

    detectMouthFocus(url)
      .then((res) => {
        if (cancelled) return;
        if (res.croppedDataUrl) {
          setCroppedUrl(res.croppedDataUrl);
          setFocusMessage(null);
        } else if (res.reason === 'no_face') {
          setFocusMessage('No mouth landmarks detected in this photo.');
        } else if (res.reason === 'cors_or_load') {
          setFocusMessage('Could not read image for AI crop — use zoom instead.');
        } else {
          setFocusMessage('AI detector unavailable — use zoom instead.');
        }
      })
      .finally(() => {
        if (!cancelled) setDetecting(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, focusMouth, url]);

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!open || !mounted) return null;

  const activeUrl = focusMouth && croppedUrl ? croppedUrl : url;

  const handleReset = () => {
    setZoom(1);
    setRotation(0);
    setBrightness(100);
    setContrast(100);
    setInvert(false);
    setFocusMouth(false);
    setCroppedUrl(null);
    setFocusMessage(null);
  };

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = activeUrl;
    a.download = `${label.replace(/[^a-z0-9_-]/gi, '_')}.jpg`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const filterCss = `brightness(${brightness}%) contrast(${contrast}%)${invert ? ' invert(1)' : ''}`;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex flex-col bg-slate-950/95 text-slate-100"
      onClick={onClose}
    >
      {/* Top Toolbar */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/95 px-4 py-2.5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-white">{label}</h3>
          <p className="text-[11px] text-slate-400">
            Clinical Photo Inspector · Scroll to zoom · Esc to close
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Zoom */}
          <div className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-800 p-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
              disabled={zoom <= 1}
              className="rounded-md p-1.5 text-slate-200 hover:bg-slate-700 disabled:opacity-40"
              aria-label="Zoom out"
            >
              <ZoomOut className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
            <span className="min-w-[44px] text-center text-xs font-medium tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(3.5, Number((z + 0.5).toFixed(1))))}
              disabled={zoom >= 3.5}
              className="rounded-md p-1.5 text-slate-200 hover:bg-slate-700 disabled:opacity-40"
              aria-label="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>

          {/* Rotate */}
          <button
            type="button"
            onClick={() => setRotation((r) => (r + 90) % 360)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            title="Rotate 90° clockwise"
          >
            <RotateCw className="h-3.5 w-3.5" strokeWidth={1.75} />
            Rotate
          </button>

          {/* AI Focus Mouth */}
          <button
            type="button"
            onClick={() => {
              setFocusMouth((prev) => !prev);
              setFocusMessage(null);
            }}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors',
              focusMouth
                ? 'border-teal-500 bg-teal-600 text-white'
                : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700',
            )}
            title="Automatically crop to the mouth & teeth using MediaPipe"
          >
            {detecting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
            ) : (
              <Focus className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
            Focus Mouth
          </button>

          {/* High-Contrast / Invert */}
          <button
            type="button"
            onClick={() => setInvert((v) => !v)}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors',
              invert
                ? 'border-amber-500 bg-amber-600/90 text-white'
                : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700',
            )}
            title="Invert colors to inspect enamel cracks or tissue margins"
          >
            <Contrast className="h-3.5 w-3.5" strokeWidth={1.75} />
            Invert
          </button>

          {/* Reset */}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            title="Reset all adjustments"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            Reset
          </button>

          {/* Download */}
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            title="Download photo"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
            Download
          </button>

          {/* Request Retake */}
          {onRequestRetake && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onRequestRetake();
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-amber-500/60 bg-amber-500/20 px-2.5 text-xs font-medium text-amber-200 hover:bg-amber-500/30"
            >
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
              Request Retake
            </button>
          )}

          {/* Close */}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close inspector"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Image Viewport */}
      <div
        className="relative flex flex-1 items-center justify-center overflow-auto p-4"
        onWheel={(e) => {
          e.stopPropagation();
          const delta = e.deltaY < 0 ? 0.25 : -0.25;
          setZoom((z) => Math.max(1, Math.min(3.5, Number((z + delta).toFixed(2)))));
        }}
      >
        <img
          src={activeUrl}
          alt={label}
          onClick={(e) => e.stopPropagation()}
          style={{
            transform: `scale(${zoom}) rotate(${rotation}deg)`,
            filter: filterCss,
          }}
          className="max-h-[75vh] max-w-full rounded-lg object-contain transition-transform duration-150 select-none"
        />

        {focusMessage && (
          <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-lg border border-amber-500/40 bg-slate-900/95 px-3 py-1.5 text-xs text-amber-300">
            {focusMessage}
          </div>
        )}
      </div>

      {/* Bottom Adjustment Bar (Brightness & Contrast for intraoral inspection) */}
      <div
        className="flex flex-wrap items-center justify-center gap-6 border-t border-slate-800 bg-slate-900/95 px-4 py-2.5 text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        <label className="flex items-center gap-2.5 text-slate-300">
          <Sun className="h-3.5 w-3.5 text-amber-400" strokeWidth={1.75} />
          <span>Brightness</span>
          <input
            type="range"
            min={50}
            max={200}
            value={brightness}
            onChange={(e) => setBrightness(Number(e.target.value))}
            className="w-28 accent-teal-500"
          />
          <span className="w-9 text-right tabular-nums text-slate-400">{brightness}%</span>
        </label>

        <label className="flex items-center gap-2.5 text-slate-300">
          <Contrast className="h-3.5 w-3.5 text-teal-400" strokeWidth={1.75} />
          <span>Contrast</span>
          <input
            type="range"
            min={50}
            max={200}
            value={contrast}
            onChange={(e) => setContrast(Number(e.target.value))}
            className="w-28 accent-teal-500"
          />
          <span className="w-9 text-right tabular-nums text-slate-400">{contrast}%</span>
        </label>
      </div>
    </div>,
    document.body,
  );
}
