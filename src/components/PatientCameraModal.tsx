'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  RefreshCw,
  ShieldAlert,
  SwitchCamera,
  X,
} from 'lucide-react';
import { ANGLE_META, getAngleLabel, type DentalAngle } from '@/lib/types';
import { cn } from '@/lib/utils';

interface PatientCameraModalProps {
  open: boolean;
  angle: DentalAngle | string;
  onClose: () => void;
  onCapture: (file: File) => void;
}

function GuidedOverlaySVG({ angle }: { angle: DentalAngle | string }) {
  switch (angle) {
    case 'frontal':
      return (
        <svg
          viewBox="0 0 320 220"
          className="h-full w-full max-w-[340px]"
          fill="none"
          aria-hidden="true"
        >
          {/* Framing brackets */}
          <path
            d="M28 52V28H52M268 28H292V52M28 168V192H52M268 192H292V168"
            stroke="rgba(45,212,191,0.9)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Lips / smile arch guide */}
          <path
            d="M44 110C72 52 118 38 160 38C202 38 248 52 276 110C248 168 202 182 160 182C118 182 72 168 44 110Z"
            stroke="rgba(255,255,255,0.85)"
            strokeWidth="2.2"
            strokeDasharray="8 6"
          />
          {/* Teeth bite horizontal line */}
          <line
            x1="64"
            y1="110"
            x2="256"
            y2="110"
            stroke="rgba(45,212,191,0.7)"
            strokeWidth="1.5"
            strokeDasharray="5 5"
          />
          {/* Center midline */}
          <line
            x1="160"
            y1="28"
            x2="160"
            y2="192"
            stroke="rgba(45,212,191,0.85)"
            strokeWidth="1.6"
            strokeDasharray="4 4"
          />
          {/* Subtle tooth block guides */}
          <rect x="136" y="72" width="22" height="36" rx="6" stroke="rgba(255,255,255,0.5)" strokeWidth="1.4" />
          <rect x="162" y="72" width="22" height="36" rx="6" stroke="rgba(255,255,255,0.5)" strokeWidth="1.4" />
          <rect x="136" y="112" width="22" height="32" rx="6" stroke="rgba(255,255,255,0.5)" strokeWidth="1.4" />
          <rect x="162" y="112" width="22" height="32" rx="6" stroke="rgba(255,255,255,0.5)" strokeWidth="1.4" />
        </svg>
      );

    case 'left_lateral':
      return (
        <svg
          viewBox="0 0 320 220"
          className="h-full w-full max-w-[340px]"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M28 52V28H52M268 28H292V52M28 168V192H52M268 192H292V168"
            stroke="rgba(45,212,191,0.9)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Side cheek opening contour */}
          <path
            d="M42 108C58 58 122 40 218 48C262 52 282 78 282 110C282 146 256 170 212 174C122 182 58 164 42 108Z"
            stroke="rgba(255,255,255,0.85)"
            strokeWidth="2.2"
            strokeDasharray="8 6"
          />
          {/* Horizontal bite plane */}
          <line
            x1="62"
            y1="110"
            x2="262"
            y2="110"
            stroke="rgba(45,212,191,0.75)"
            strokeWidth="1.6"
            strokeDasharray="5 5"
          />
          {/* Left directional arrow */}
          <path
            d="M96 34H58M58 34L70 22M58 34L70 46"
            stroke="rgba(45,212,191,0.95)"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="92" y="76" width="38" height="32" rx="7" stroke="rgba(255,255,255,0.45)" strokeWidth="1.4" />
          <rect x="134" y="78" width="42" height="30" rx="7" stroke="rgba(255,255,255,0.45)" strokeWidth="1.4" />
          <rect x="180" y="80" width="44" height="28" rx="7" stroke="rgba(255,255,255,0.45)" strokeWidth="1.4" />
          <rect x="92" y="112" width="38" height="30" rx="7" stroke="rgba(255,255,255,0.45)" strokeWidth="1.4" />
          <rect x="134" y="112" width="42" height="28" rx="7" stroke="rgba(255,255,255,0.45)" strokeWidth="1.4" />
          <rect x="180" y="112" width="44" height="26" rx="7" stroke="rgba(255,255,255,0.45)" strokeWidth="1.4" />
        </svg>
      );

    case 'right_lateral':
      return (
        <svg
          viewBox="0 0 320 220"
          className="h-full w-full max-w-[340px]"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M28 52V28H52M268 28H292V52M28 168V192H52M268 192H292V168"
            stroke="rgba(45,212,191,0.9)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <g transform="translate(320,0) scale(-1,1)">
            <path
              d="M42 108C58 58 122 40 218 48C262 52 282 78 282 110C282 146 256 170 212 174C122 182 58 164 42 108Z"
              stroke="rgba(255,255,255,0.85)"
              strokeWidth="2.2"
              strokeDasharray="8 6"
            />
            <line
              x1="62"
              y1="110"
              x2="262"
              y2="110"
              stroke="rgba(45,212,191,0.75)"
              strokeWidth="1.6"
              strokeDasharray="5 5"
            />
            <rect x="92" y="76" width="38" height="32" rx="7" stroke="rgba(255,255,255,0.45)" strokeWidth="1.4" />
            <rect x="134" y="78" width="42" height="30" rx="7" stroke="rgba(255,255,255,0.45)" strokeWidth="1.4" />
            <rect x="180" y="80" width="44" height="28" rx="7" stroke="rgba(255,255,255,0.45)" strokeWidth="1.4" />
            <rect x="92" y="112" width="38" height="30" rx="7" stroke="rgba(255,255,255,0.45)" strokeWidth="1.4" />
            <rect x="134" y="112" width="42" height="28" rx="7" stroke="rgba(255,255,255,0.45)" strokeWidth="1.4" />
            <rect x="180" y="112" width="44" height="26" rx="7" stroke="rgba(255,255,255,0.45)" strokeWidth="1.4" />
          </g>
          {/* Right directional arrow */}
          <path
            d="M224 34H262M262 34L250 22M262 34L250 46"
            stroke="rgba(45,212,191,0.95)"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'upper_occlusal':
      return (
        <svg
          viewBox="0 0 320 220"
          className="h-full w-full max-w-[340px]"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M28 52V28H52M268 28H292V52M28 168V192H52M268 192H292V168"
            stroke="rgba(45,212,191,0.9)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Outer upper arch */}
          <path
            d="M60 184C60 88 100 32 160 32C220 32 260 88 260 184"
            stroke="rgba(255,255,255,0.88)"
            strokeWidth="2.4"
            strokeDasharray="8 6"
            strokeLinecap="round"
          />
          {/* Inner palate arch */}
          <path
            d="M104 176C104 114 126 78 160 78C194 78 216 114 216 176"
            stroke="rgba(45,212,191,0.7)"
            strokeWidth="1.8"
            strokeDasharray="5 5"
            strokeLinecap="round"
          />
          {/* Upward arrow */}
          <path
            d="M160 188V130M160 130L144 146M160 130L176 146"
            stroke="rgba(45,212,191,0.95)"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'lower_occlusal':
      return (
        <svg
          viewBox="0 0 320 220"
          className="h-full w-full max-w-[340px]"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M28 52V28H52M268 28H292V52M28 168V192H52M268 192H292V168"
            stroke="rgba(45,212,191,0.9)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Outer lower arch */}
          <path
            d="M60 36C60 132 100 188 160 188C220 188 260 132 260 36"
            stroke="rgba(255,255,255,0.88)"
            strokeWidth="2.4"
            strokeDasharray="8 6"
            strokeLinecap="round"
          />
          {/* Inner lower arch */}
          <path
            d="M104 44C104 106 126 142 160 142C194 142 216 106 216 44"
            stroke="rgba(45,212,191,0.7)"
            strokeWidth="1.8"
            strokeDasharray="5 5"
            strokeLinecap="round"
          />
          {/* Downward arrow */}
          <path
            d="M160 32V90M160 90L144 74M160 90L176 74"
            stroke="rgba(45,212,191,0.95)"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'extraoral':
    default:
      return (
        <svg
          viewBox="0 0 320 260"
          className="h-full w-full max-w-[320px]"
          fill="none"
          aria-hidden="true"
        >
          {/* Face oval */}
          <ellipse
            cx="160"
            cy="128"
            rx="82"
            ry="102"
            stroke="rgba(255,255,255,0.86)"
            strokeWidth="2.2"
            strokeDasharray="8 6"
          />
          {/* Vertical midline */}
          <line
            x1="160"
            y1="26"
            x2="160"
            y2="230"
            stroke="rgba(45,212,191,0.55)"
            strokeWidth="1.4"
            strokeDasharray="4 4"
          />
          {/* Smile guide */}
          <path
            d="M118 164C132 184 146 190 160 190C174 190 188 184 202 164"
            stroke="rgba(45,212,191,0.9)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* Corner guides */}
          <path
            d="M44 58V28H74M246 28H276V58M44 202V232H74M246 232H276V202"
            stroke="rgba(45,212,191,0.9)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

export function PatientCameraModal({
  open,
  angle,
  onClose,
  onCapture,
}: PatientCameraModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [status, setStatus] = useState<'starting' | 'ready' | 'error'>('starting');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [capturing, setCapturing] = useState(false);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startStream = useCallback(
    async (mode: 'environment' | 'user') => {
      stopStream();
      setStatus('starting');
      setErrorMessage(null);

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setStatus('error');
        setErrorMessage(
          'Live camera is not available in this browser. Please close this window and use "Take / Upload Photo" instead.',
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setStatus('ready');
      } catch (err) {
        stopStream();
        setStatus('error');
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setErrorMessage(
            'Camera permission was denied. You can allow camera access in your browser settings, or close this window and use the "Take / Upload Photo" button.',
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setErrorMessage(
            'No camera was detected on this device. Please use "Take / Upload Photo" to select a photo from your gallery.',
          );
        } else {
          setErrorMessage(
            'We could not start the live camera right now. Please close this window and use "Take / Upload Photo" instead.',
          );
        }
      }
    },
    [stopStream],
  );

  useEffect(() => {
    if (!open) {
      stopStream();
      return;
    }
    startStream(facingMode);

    return () => {
      stopStream();
    };
  }, [open, facingMode, startStream, stopStream]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const handleFlipCamera = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  const handleCapture = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || status !== 'ready' || capturing) return;

    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 960;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setCapturing(true);

    if (facingMode === 'user') {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, width, height);

    canvas.toBlob(
      (blob) => {
        setCapturing(false);
        if (!blob) return;
        const safeAngle = String(angle || 'photo').replace(/[^a-z0-9_-]/gi, '_');
        const file = new File([blob], `dental-${safeAngle}-${Date.now()}.jpg`, {
          type: 'image/jpeg',
          lastModified: Date.now(),
        });
        stopStream();
        onCapture(file);
        onClose();
      },
      'image/jpeg',
      0.92,
    );
  };

  if (!open) return null;

  const meta = ANGLE_META[angle as DentalAngle];
  const label = meta ? meta.label : getAngleLabel(angle);
  const tip = meta?.tip || 'Align your mouth within the guide and hold steady.';

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-white"
      role="dialog"
      aria-modal="true"
      aria-label={`Guided camera for ${label}`}
    >
      {/* Top bar */}
      <div className="relative z-10 flex items-center justify-between bg-slate-950/80 px-4 py-3 backdrop-blur-md">
        <div className="min-w-0 pr-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-400">
            Guided Camera
          </p>
          <h2 className="truncate text-base font-bold text-white">{label}</h2>
        </div>

        <button
          type="button"
          onClick={() => {
            stopStream();
            onClose();
          }}
          aria-label="Close camera"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Live viewfinder */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-black">
        {status === 'error' ? (
          <div className="mx-6 max-w-sm rounded-3xl border border-white/15 bg-slate-900/95 p-6 text-center shadow-xl">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h3 className="text-base font-semibold text-white">Camera unavailable</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              {errorMessage}
            </p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => startStream(facingMode)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-500"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Try Again
              </button>
              <button
                type="button"
                onClick={() => {
                  stopStream();
                  onClose();
                }}
                className="inline-flex flex-1 items-center justify-center rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
              >
                Use Upload Instead
              </button>
            </div>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className={cn(
                'h-full w-full object-cover',
                facingMode === 'user' && '-scale-x-100',
              )}
            />

            {/* Shutter flash */}
            {capturing && (
              <div className="pointer-events-none absolute inset-0 bg-white/60 transition-opacity" />
            )}

            {/* Alignment overlay */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-6">
              <GuidedOverlaySVG angle={angle} />
            </div>

            {/* Top instruction pill */}
            <div className="pointer-events-none absolute inset-x-4 top-4 flex justify-center">
              <p className="max-w-xs rounded-full bg-slate-950/70 px-3.5 py-1.5 text-center text-[11px] font-medium text-slate-100 backdrop-blur-sm">
                {status === 'starting' ? 'Starting camera…' : tip}
              </p>
            </div>
          </>
        )}

        <canvas ref={canvasRef} className="hidden" />
      </div>

      {/* Bottom shutter controls */}
      <div className="relative z-10 flex items-center justify-around bg-slate-950/90 px-6 pb-8 pt-5 backdrop-blur-md">
        {/* Cancel */}
        <button
          type="button"
          onClick={() => {
            stopStream();
            onClose();
          }}
          className="inline-flex h-12 min-w-[68px] items-center justify-center rounded-full border border-white/20 bg-white/10 px-4 text-xs font-semibold text-white transition-colors hover:bg-white/20"
        >
          Cancel
        </button>

        {/* Big circular shutter */}
        <button
          type="button"
          onClick={handleCapture}
          disabled={status !== 'ready' || capturing}
          aria-label="Capture photo"
          className={cn(
            'relative flex h-[76px] w-[76px] items-center justify-center rounded-full border-4 border-white p-1 transition-transform active:scale-95',
            status === 'ready'
              ? 'cursor-pointer bg-white/15 hover:bg-white/25'
              : 'cursor-not-allowed opacity-40',
          )}
        >
          <span className="flex h-full w-full items-center justify-center rounded-full bg-white text-slate-900 shadow-lg">
            <Camera className="h-6 w-6 text-teal-600" />
          </span>
        </button>

        {/* Flip front / back camera */}
        <button
          type="button"
          onClick={handleFlipCamera}
          aria-label="Switch camera"
          className="inline-flex h-12 min-w-[68px] flex-col items-center justify-center gap-0.5 rounded-full border border-white/20 bg-white/10 px-3 text-[10px] font-semibold text-white transition-colors hover:bg-white/20"
        >
          <SwitchCamera className="h-4 w-4" />
          <span>{facingMode === 'environment' ? 'Back' : 'Front'}</span>
        </button>
      </div>
    </div>
  );
}
