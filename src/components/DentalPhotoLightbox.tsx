'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Contrast,
  Download,
  Eraser,
  Focus,
  Loader2,
  Pencil,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Sun,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { detectMouthFocus, toCorsSafeImageUrl } from '@/lib/mouthDetector';
import { cn } from '@/lib/utils';

type AnnotationColor = '#ef4444' | '#f59e0b';

interface AnnotationStroke {
  color: AnnotationColor;
  width: number;
  points: { x: number; y: number }[];
}

const PEN_COLORS: { value: AnnotationColor; label: string; dotClass: string }[] = [
  { value: '#ef4444', label: 'Red', dotClass: 'bg-red-500' },
  { value: '#f59e0b', label: 'Amber', dotClass: 'bg-amber-500' },
];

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

  // Annotation state
  const [annotateMode, setAnnotateMode] = useState(false);
  const [penColor, setPenColor] = useState<AnnotationColor>('#ef4444');
  const [strokes, setStrokes] = useState<AnnotationStroke[]>([]);
  const [downloadingAnnotated, setDownloadingAnnotated] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  const redrawCanvas = useCallback((strokeList: AnnotationStroke[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const stroke of strokeList) {
      if (stroke.points.length === 0) continue;
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = Math.max(2, stroke.width * canvas.width);
      ctx.beginPath();
      const first = stroke.points[0];
      ctx.moveTo(first.x * canvas.width, first.y * canvas.height);
      if (stroke.points.length === 1) {
        ctx.lineTo(first.x * canvas.width + 0.1, first.y * canvas.height + 0.1);
      } else {
        for (let i = 1; i < stroke.points.length; i += 1) {
          const pt = stroke.points[i];
          ctx.lineTo(pt.x * canvas.width, pt.y * canvas.height);
        }
      }
      ctx.stroke();
    }
  }, []);

  const syncCanvasSize = useCallback(() => {
    const img = imgRef.current;
    const canvas = canvasRef.current;
    if (!img || !canvas) return;
    const rect = img.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    // Account for rotation & zoom when sizing the internal canvas resolution
    const w = img.clientWidth;
    const h = img.clientHeight;
    if (w > 0 && h > 0) {
      const dpr = window.devicePixelRatio || 1;
      const targetW = Math.round(w * dpr);
      const targetH = Math.round(h * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      redrawCanvas(strokes);
    }
  }, [redrawCanvas, strokes]);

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
    setAnnotateMode(false);
    setStrokes([]);
  }, [open, url]);

  useEffect(() => {
    redrawCanvas(strokes);
  }, [strokes, redrawCanvas]);

  useEffect(() => {
    if (!open) return;
    const onResize = () => syncCanvasSize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [open, syncCanvasSize]);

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
    setStrokes([]);
  };

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    // Map screen pointer into unrotated local canvas coordinates
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const rad = (-rotation * Math.PI) / 180;
    const unrotX = dx * Math.cos(rad) - dy * Math.sin(rad);
    const unrotY = dx * Math.sin(rad) + dy * Math.cos(rad);

    const localW = canvas.clientWidth * zoom;
    const localH = canvas.clientHeight * zoom;
    if (localW <= 0 || localH <= 0) return null;

    const nx = Math.max(0, Math.min(1, (unrotX + localW / 2) / localW));
    const ny = Math.max(0, Math.min(1, (unrotY + localH / 2) / localH));
    return { x: nx, y: ny };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!annotateMode) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getNormalizedPoint(e);
    if (!pt) return;
    drawingRef.current = true;
    const newStroke: AnnotationStroke = {
      color: penColor,
      width: 0.0055,
      points: [pt],
    };
    setStrokes((prev) => [...prev, newStroke]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!annotateMode || !drawingRef.current) return;
    e.stopPropagation();
    const pt = getNormalizedPoint(e);
    if (!pt) return;
    setStrokes((prev) => {
      if (prev.length === 0) return prev;
      const next = prev.slice(0, -1);
      const last = prev[prev.length - 1];
      next.push({ ...last, points: [...last.points, pt] });
      return next;
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    e.stopPropagation();
    drawingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture already released
    }
  };

  const handleUndo = () => {
    setStrokes((prev) => prev.slice(0, -1));
  };

  const handleClearAnnotations = () => {
    setStrokes([]);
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

  const handleDownloadAnnotated = async () => {
    if (!activeUrl) return;
    setDownloadingAnnotated(true);
    setFocusMessage(null);
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image load failed'));
        img.src = toCorsSafeImageUrl(activeUrl);
      });

      const w = img.naturalWidth || imgRef.current?.naturalWidth || 1200;
      const h = img.naturalHeight || imgRef.current?.naturalHeight || 900;
      const rad = (rotation * Math.PI) / 180;
      const swap = rotation % 180 !== 0;

      const out = document.createElement('canvas');
      out.width = swap ? h : w;
      out.height = swap ? w : h;
      const ctx = out.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      ctx.save();
      ctx.translate(out.width / 2, out.height / 2);
      ctx.rotate(rad);
      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)${invert ? ' invert(1)' : ''}`;
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.filter = 'none';

      // Draw strokes in image coordinate space
      ctx.translate(-w / 2, -h / 2);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const stroke of strokes) {
        if (stroke.points.length === 0) continue;
        ctx.strokeStyle = stroke.color;
        ctx.lineWidth = Math.max(3, stroke.width * w);
        ctx.beginPath();
        const first = stroke.points[0];
        ctx.moveTo(first.x * w, first.y * h);
        if (stroke.points.length === 1) {
          ctx.lineTo(first.x * w + 0.5, first.y * h + 0.5);
        } else {
          for (let i = 1; i < stroke.points.length; i += 1) {
            ctx.lineTo(stroke.points[i].x * w, stroke.points[i].y * h);
          }
        }
        ctx.stroke();
      }
      ctx.restore();

      const dataUrl = out.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${label.replace(/[^a-z0-9_-]/gi, '_')}_annotated.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch {
      setFocusMessage('Could not export annotated PNG due to image CORS restrictions.');
    } finally {
      setDownloadingAnnotated(false);
    }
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

          {/* Annotate Toggle */}
          <button
            type="button"
            onClick={() => {
              setAnnotateMode((prev) => !prev);
              setTimeout(() => syncCanvasSize(), 0);
            }}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors',
              annotateMode
                ? 'border-rose-500 bg-rose-600 text-white'
                : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700',
            )}
            title="Toggle freehand annotation pen"
          >
            <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
            Annotate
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

          {/* Download / Download Annotated */}
          {strokes.length > 0 ? (
            <button
              type="button"
              onClick={handleDownloadAnnotated}
              disabled={downloadingAnnotated}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-teal-500/60 bg-teal-600/90 px-2.5 text-xs font-medium text-white hover:bg-teal-600 disabled:opacity-50"
              title="Download PNG combining image and annotations"
            >
              {downloadingAnnotated ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
              ) : (
                <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
              Download Annotated
            </button>
          ) : (
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
              title="Download photo"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              Download
            </button>
          )}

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
        <div
          className="relative inline-flex items-center justify-center transition-transform duration-150"
          style={{
            transform: `scale(${zoom}) rotate(${rotation}deg)`,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <img
            ref={imgRef}
            src={activeUrl}
            alt={label}
            draggable={false}
            onLoad={syncCanvasSize}
            style={{ filter: filterCss }}
            className="max-h-[75vh] max-w-full rounded-lg object-contain select-none"
          />
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={cn(
              'absolute inset-0 h-full w-full rounded-lg',
              annotateMode
                ? 'cursor-crosshair touch-none pointer-events-auto'
                : 'pointer-events-none',
            )}
          />
        </div>

        {/* Floating Annotation Controls */}
        {(annotateMode || strokes.length > 0) && (
          <div
            className="absolute top-3 left-1/2 flex -translate-x-1/2 flex-wrap items-center gap-1.5 rounded-xl border border-slate-700/90 bg-slate-900/95 px-2.5 py-1.5 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            {PEN_COLORS.map((color) => (
              <button
                key={color.value}
                type="button"
                onClick={() => {
                  setPenColor(color.value);
                  setAnnotateMode(true);
                }}
                aria-label={`${color.label} pen`}
                className={cn(
                  'inline-flex h-7 items-center gap-1.5 rounded-lg border px-2 text-[11px] font-medium transition-colors',
                  penColor === color.value && annotateMode
                    ? 'border-white/60 bg-slate-700 text-white'
                    : 'border-slate-700 bg-slate-800/80 text-slate-300 hover:bg-slate-700',
                )}
              >
                <span className={cn('h-2.5 w-2.5 rounded-full', color.dotClass)} />
                {color.label}
              </button>
            ))}

            <div className="mx-0.5 h-4 w-px bg-slate-700" />

            <button
              type="button"
              onClick={handleUndo}
              disabled={strokes.length === 0}
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 text-[11px] font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40"
              title="Undo last stroke"
            >
              <Undo2 className="h-3 w-3" strokeWidth={1.75} />
              Undo
            </button>

            <button
              type="button"
              onClick={handleClearAnnotations}
              disabled={strokes.length === 0}
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 text-[11px] font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40"
              title="Clear all annotations"
            >
              <Eraser className="h-3 w-3" strokeWidth={1.75} />
              Clear
            </button>
          </div>
        )}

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
