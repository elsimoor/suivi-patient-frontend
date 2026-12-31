'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Focus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Sun,
  SwitchCamera,
  X,
  Zap,
  ZapOff,
} from 'lucide-react';
import { ANGLE_META, getAngleLabel, type DentalAngle } from '@/lib/types';
import {
  analyzeMouthFrame,
  getMouthLandmarker,
  type MouthDetectionResult,
} from '@/lib/mouthDetector';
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
  const analysisCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [status, setStatus] = useState<'starting' | 'ready' | 'error'>('starting');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [capturing, setCapturing] = useState(false);

  // Smart Tooth Focus & Quality Guidance
  const [zoom, setZoom] = useState<1 | 1.5 | 2>(1);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [autoShutter, setAutoShutter] = useState(true);
  const [autoCountdown, setAutoCountdown] = useState<number | null>(null);
  const [aiMouth, setAiMouth] = useState<MouthDetectionResult>({
    detected: false,
    centered: false,
    closeEnough: false,
    locked: false,
    status: 'loading',
    hint: 'AI loading…',
  });
  const landmarkerRef = useRef<Awaited<ReturnType<typeof getMouthLandmarker>>>(null);
  const lastMouthBoxRef = useRef<MouthDetectionResult['mouthBox'] | null>(null);
  const lastLockRef = useRef<number | null>(null);
  const captureRef = useRef<() => void>(() => {});
  const [quality, setQuality] = useState<{
    lightStatus: 'dark' | 'good' | 'bright';
    lightLabel: string;
    focusStatus: 'blurry' | 'sharp';
    focusLabel: string;
    score: number;
    ready: boolean;
    summary: string;
  }>({
    lightStatus: 'good',
    lightLabel: 'Checking…',
    focusStatus: 'sharp',
    focusLabel: 'Checking…',
    score: 0,
    ready: false,
    summary: 'Analyzing frame…',
  });

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setTorchSupported(false);
    setTorchOn(false);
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
        const [videoTrack] = stream.getVideoTracks();
        if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
          try {
            const caps = videoTrack.getCapabilities() as MediaTrackCapabilities & {
              torch?: boolean;
            };
            setTorchSupported(Boolean(caps.torch));
          } catch {
            setTorchSupported(false);
          }
        } else {
          setTorchSupported(false);
        }
        setTorchOn(false);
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

  // Lazily load MediaPipe FaceLandmarker (100% free, on-device, zero API key)
  useEffect(() => {
    if (!open || status !== 'ready') return;
    let active = true;

    void getMouthLandmarker().then((lm) => {
      if (!active) return;
      landmarkerRef.current = lm;
      if (!lm) {
        setAiMouth({
          detected: false,
          centered: false,
          closeEnough: false,
          locked: false,
          status: 'unavailable',
          hint: 'Manual guide active',
        });
      }
    });

    const interval = window.setInterval(() => {
      const video = videoRef.current;
      const lm = landmarkerRef.current;
      if (!video || !lm || video.readyState < 2) return;
      const res = analyzeMouthFrame(lm, video, performance.now(), zoom);
      if (res.mouthBox) {
        lastMouthBoxRef.current = res.mouthBox;
      }
      setAiMouth(res);
    }, 350);

    return () => {
      active = false;
      window.clearInterval(interval);
      lastLockRef.current = null;
      setAutoCountdown(null);
    };
  }, [open, status, zoom]);

  // Trigger smart auto-shutter when AI mouth lock + good light + sharp focus hold steady
  useEffect(() => {
    if (!open || status !== 'ready' || !autoShutter || capturing) {
      lastLockRef.current = null;
      setAutoCountdown(null);
      return;
    }
    const allGood = aiMouth.locked && quality.ready;
    if (!allGood) {
      lastLockRef.current = null;
      setAutoCountdown(null);
      return;
    }

    if (lastLockRef.current === null) {
      lastLockRef.current = Date.now();
    }

    const timer = window.setInterval(() => {
      if (lastLockRef.current === null) return;
      const elapsed = Date.now() - lastLockRef.current;
      const remaining = Math.ceil((1800 - elapsed) / 900);
      if (elapsed >= 1800) {
        window.clearInterval(timer);
        lastLockRef.current = null;
        setAutoCountdown(null);
        captureRef.current();
      } else {
        setAutoCountdown(Math.max(1, remaining));
      }
    }, 150);

    return () => window.clearInterval(timer);
  }, [open, status, autoShutter, capturing, aiMouth.locked, quality.ready]);

  // Real-time brightness & sharpness analyzer on center mouth region (~450ms)
  useEffect(() => {
    if (!open || status !== 'ready') return;

    const analyzeFrame = () => {
      const video = videoRef.current;
      const canvas = analysisCanvasRef.current;
      if (!video || !canvas || video.readyState < 2) return;
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      if (!vw || !vh) return;

      // Sample center 44% region (mouth area) scaled down for fast analysis
      const sampleW = 120;
      const sampleH = 90;
      canvas.width = sampleW;
      canvas.height = sampleH;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      const cropW = vw * (0.5 / zoom);
      const cropH = vh * (0.5 / zoom);
      const sx = Math.max(0, (vw - cropW) / 2);
      const sy = Math.max(0, (vh - cropH) / 2);

      ctx.drawImage(video, sx, sy, cropW, cropH, 0, 0, sampleW, sampleH);
      const imageData = ctx.getImageData(0, 0, sampleW, sampleH).data;

      const gray = new Float32Array(sampleW * sampleH);
      let lumSum = 0;
      for (let i = 0; i < sampleW * sampleH; i += 1) {
        const idx = i * 4;
        const y = 0.299 * imageData[idx] + 0.587 * imageData[idx + 1] + 0.114 * imageData[idx + 2];
        gray[i] = y;
        lumSum += y;
      }
      const avgLum = lumSum / (sampleW * sampleH);

      // Laplacian edge variance for sharpness / focus detection
      let lapSum = 0;
      let lapSqSum = 0;
      let count = 0;
      for (let y = 1; y < sampleH - 1; y += 1) {
        for (let x = 1; x < sampleW - 1; x += 1) {
          const i = y * sampleW + x;
          const lap =
            gray[i - sampleW] +
            gray[i + sampleW] +
            gray[i - 1] +
            gray[i + 1] -
            4 * gray[i];
          lapSum += lap;
          lapSqSum += lap * lap;
          count += 1;
        }
      }
      const lapMean = count > 0 ? lapSum / count : 0;
      const lapVar = count > 0 ? lapSqSum / count - lapMean * lapMean : 0;

      // Brightness scoring
      let lightStatus: 'dark' | 'good' | 'bright' = 'good';
      let lightLabel = 'Good lighting';
      let lightScore = 100;
      if (avgLum < 68) {
        lightStatus = 'dark';
        lightLabel = 'Too dark';
        lightScore = Math.max(20, Math.round((avgLum / 68) * 75));
      } else if (avgLum > 210) {
        lightStatus = 'bright';
        lightLabel = 'Overexposed';
        lightScore = Math.max(30, Math.round(((255 - avgLum) / 45) * 75));
      } else {
        lightStatus = 'good';
        lightLabel = 'Good lighting';
        const distFromIdeal = Math.abs(avgLum - 135) / 75;
        lightScore = Math.round(98 - distFromIdeal * 16);
      }

      // Sharpness scoring
      const focusStatus: 'blurry' | 'sharp' = lapVar >= 85 ? 'sharp' : 'blurry';
      const focusLabel = focusStatus === 'sharp' ? 'Sharp focus!' : 'Hold steady';
      const focusScore =
        lapVar >= 220
          ? 99
          : lapVar >= 85
            ? Math.round(78 + ((lapVar - 85) / 135) * 20)
            : Math.max(25, Math.round((lapVar / 85) * 70));

      const score = Math.min(99, Math.max(20, Math.round(lightScore * 0.5 + focusScore * 0.5)));
      const ready = lightStatus === 'good' && focusStatus === 'sharp';

      let summary = `Ready · ${score}%`;
      if (lightStatus === 'dark') {
        summary = `Adjust light · ${score}%`;
      } else if (lightStatus === 'bright') {
        summary = `Too bright · ${score}%`;
      } else if (focusStatus === 'blurry') {
        summary = `Hold steady · ${score}%`;
      }

      setQuality({
        lightStatus,
        lightLabel,
        focusStatus,
        focusLabel,
        score,
        ready,
        summary,
      });
    };

    analyzeFrame();
    const timer = window.setInterval(analyzeFrame, 450);
    return () => window.clearInterval(timer);
  }, [open, status, zoom]);

  const handleToggleTorch = async () => {
    const [track] = streamRef.current?.getVideoTracks() || [];
    if (!track || !torchSupported) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  };

  const handleFlipCamera = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  const handleCapture = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || status !== 'ready' || capturing) return;

    const videoWidth = video.videoWidth || 1280;
    const videoHeight = video.videoHeight || 960;

    // Prefer MediaPipe mouth bounding box so uploaded photos focus cleanly on teeth & lips
    const box = lastMouthBoxRef.current;
    let sx = (videoWidth - videoWidth / zoom) / 2;
    let sy = (videoHeight - videoHeight / zoom) / 2;
    let cropWidth = videoWidth / zoom;
    let cropHeight = videoHeight / zoom;

    if (box && box.width > 0.08 && box.height > 0.06) {
      cropWidth = Math.max(240, Math.min(videoWidth, box.width * videoWidth));
      cropHeight = Math.max(180, Math.min(videoHeight, box.height * videoHeight));
      sx = Math.max(0, Math.min(videoWidth - cropWidth, box.x * videoWidth));
      sy = Math.max(0, Math.min(videoHeight - cropHeight, box.y * videoHeight));
    }

    const outW = Math.round(Math.min(1280, Math.max(640, cropWidth)));
    const outH = Math.round(outW * (cropHeight / cropWidth));

    canvas.width = outW;
    canvas.height = outH;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setCapturing(true);

    if (facingMode === 'user') {
      ctx.translate(outW, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, sx, sy, cropWidth, cropHeight, 0, 0, outW, outH);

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

  captureRef.current = handleCapture;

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
              style={{
                transform: `${facingMode === 'user' ? 'scaleX(-1) ' : ''}scale(${zoom})`,
              }}
              className="h-full w-full object-cover transition-transform duration-200"
            />

            {/* Shutter flash */}
            {capturing && (
              <div className="pointer-events-none absolute inset-0 bg-white/60 transition-opacity" />
            )}

            {/* Alignment overlay */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-6">
              <GuidedOverlaySVG angle={angle} />
            </div>

            {/* Top instruction pill & torch toggle */}
            <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
              <div className="w-9 shrink-0" />
              <p className="pointer-events-none max-w-xs rounded-full bg-slate-950/70 px-3.5 py-1.5 text-center text-[11px] font-medium text-slate-100 backdrop-blur-sm">
                {status === 'starting' ? 'Starting camera…' : tip}
              </p>
              {torchSupported ? (
                <button
                  type="button"
                  onClick={handleToggleTorch}
                  aria-label={torchOn ? 'Turn flash off' : 'Turn flash on'}
                  className={cn(
                    'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border backdrop-blur-sm transition-colors',
                    torchOn
                      ? 'border-amber-300 bg-amber-400 text-slate-950'
                      : 'border-white/20 bg-slate-950/70 text-white hover:bg-slate-900',
                  )}
                >
                  {torchOn ? <Zap className="h-4 w-4" /> : <ZapOff className="h-4 w-4" />}
                </button>
              ) : (
                <div className="w-9 shrink-0" />
              )}
            </div>

            {/* Real-time smart quality meters + Zoom controls */}
            {status === 'ready' && (
              <div className="absolute inset-x-4 bottom-3 flex flex-col items-center gap-2">
                {/* Lighting & Sharpness pills */}
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold backdrop-blur-md',
                      quality.lightStatus === 'good'
                        ? 'bg-emerald-500/25 text-emerald-100 ring-1 ring-emerald-400/50'
                        : 'bg-amber-500/25 text-amber-100 ring-1 ring-amber-400/50',
                    )}
                  >
                    <Sun className="h-3 w-3" />
                    {quality.lightLabel}
                  </span>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold backdrop-blur-md',
                      quality.focusStatus === 'sharp'
                        ? 'bg-emerald-500/25 text-emerald-100 ring-1 ring-emerald-400/50'
                        : 'bg-amber-500/25 text-amber-100 ring-1 ring-amber-400/50',
                    )}
                  >
                    <Focus className="h-3 w-3" />
                    {quality.focusLabel}
                  </span>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold backdrop-blur-md',
                      aiMouth.locked
                        ? 'bg-emerald-500/35 text-emerald-100 ring-1 ring-emerald-400/70'
                        : aiMouth.status === 'unavailable'
                          ? 'bg-slate-900/70 text-slate-300 ring-1 ring-white/15'
                          : 'bg-sky-500/25 text-sky-100 ring-1 ring-sky-400/50',
                    )}
                  >
                    <Sparkles className="h-3 w-3" />
                    {aiMouth.hint}
                  </span>
                </div>

                {/* Zoom toggle, Auto-Shutter & Combined Quality Indicator Pill */}
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAutoShutter((v) => !v)}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold backdrop-blur-md transition-colors',
                      autoShutter
                        ? 'border-teal-400/70 bg-teal-500/30 text-teal-100'
                        : 'border-white/20 bg-slate-950/75 text-white/70',
                    )}
                  >
                    <Sparkles className="h-3 w-3" />
                    Auto {autoShutter ? 'ON' : 'OFF'}
                  </button>

                  {autoCountdown !== null && (
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold tabular-nums text-white ring-2 ring-white">
                      {autoCountdown}
                    </span>
                  )}
                  <div className="inline-flex items-center rounded-full border border-white/15 bg-slate-950/75 p-0.5 backdrop-blur-md">
                    {([1, 1.5, 2] as const).map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setZoom(level)}
                        className={cn(
                          'rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors',
                          zoom === level
                            ? 'bg-teal-400 text-slate-950 shadow-sm'
                            : 'text-white/80 hover:text-white',
                        )}
                      >
                        {level}x
                      </button>
                    ))}
                  </div>

                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold shadow-lg backdrop-blur-md',
                      quality.ready
                        ? 'bg-emerald-500/90 text-white'
                        : 'bg-amber-500/90 text-slate-950',
                    )}
                  >
                    <span
                      className={cn(
                        'h-2 w-2 rounded-full',
                        quality.ready ? 'bg-white animate-pulse' : 'bg-slate-950/70',
                      )}
                    />
                    {quality.summary}
                  </span>
                </div>
              </div>
            )}
          </>
        )}

        <canvas ref={canvasRef} className="hidden" />
        <canvas ref={analysisCanvasRef} className="hidden" />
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
