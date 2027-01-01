'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Mic, Send, X } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export interface VoiceMessageButtonProps {
  onSend: (audioBlob: Blob, durationSec: number) => Promise<void> | void;
  disabled?: boolean;
  className?: string;
}

function formatDuration(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function pickSupportedMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return undefined;
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  return candidates.find((t) => MediaRecorder.isTypeSupported(t));
}

export function VoiceMessageButton({ onSend, disabled = false, className }: VoiceMessageButtonProps) {
  const [recording, setRecording] = useState(false);
  const [sending, setSending] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startedAtRef = useRef<number>(0);
  const cancelFlagRef = useRef<boolean>(false);

  const cleanup = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    recorderRef.current = null;
    chunksRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      cancelFlagRef.current = true;
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      cleanup();
    };
  }, [cleanup]);

  const startRecording = async () => {
    if (disabled || sending || recording) return;

    if (
      typeof window === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      toast.error('Voice recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = pickSupportedMimeType();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

      streamRef.current = stream;
      recorderRef.current = recorder;
      chunksRef.current = [];
      cancelFlagRef.current = false;
      startedAtRef.current = Date.now();
      setElapsedSec(0);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const shouldCancel = cancelFlagRef.current;
        const durationSec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
        const finalMime = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: finalMime });

        cleanup();
        setRecording(false);
        setElapsedSec(0);

        if (shouldCancel) return;
        if (blob.size === 0) {
          toast.error('Recording was empty. Please try again.');
          return;
        }

        try {
          setSending(true);
          await onSend(blob, durationSec);
        } catch (err) {
          toast.error(err instanceof Error ? err.message : 'Failed to send voice message');
        } finally {
          setSending(false);
        }
      };

      recorder.onerror = () => {
        cleanup();
        setRecording(false);
        setElapsedSec(0);
        toast.error('Could not record audio. Please check your microphone.');
      };

      recorder.start();
      setRecording(true);
      timerRef.current = window.setInterval(() => {
        setElapsedSec(Math.floor((Date.now() - startedAtRef.current) / 1000));
      }, 250);
    } catch (err) {
      cleanup();
      const errName = err instanceof Error ? err.name : '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        toast.error('Microphone access denied. Please allow mic permissions in your browser.');
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        toast.error('No microphone detected on this device.');
      } else {
        toast.error('Could not start voice recording.');
      }
    }
  };

  const stopAndSend = () => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === 'inactive') return;
    cancelFlagRef.current = false;
    recorder.stop();
  };

  const cancelRecording = () => {
    const recorder = recorderRef.current;
    cancelFlagRef.current = true;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    } else {
      cleanup();
      setRecording(false);
      setElapsedSec(0);
    }
  };

  if (sending) {
    return (
      <div
        className={cn(
          'inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-surface-muted px-3 text-xs font-medium text-muted-foreground',
          className,
        )}
      >
        <Loader2 className="h-4 w-4 animate-spin text-teal-700 dark:text-teal-400" strokeWidth={1.75} />
        <span>Sending</span>
      </div>
    );
  }

  if (recording) {
    return (
      <div
        className={cn(
          'inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 pl-2.5 pr-1 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300',
          className,
        )}
        role="status"
        aria-live="polite"
      >
        <span className="h-2 w-2 shrink-0 rounded-full bg-rose-600 dark:bg-rose-400" />
        <span className="min-w-[3rem] text-xs font-semibold tabular-nums">
          {formatDuration(elapsedSec)}
        </span>
        <button
          type="button"
          onClick={stopAndSend}
          title="Stop and send voice note"
          aria-label="Stop and send voice note"
          className="inline-flex h-7 items-center gap-1 rounded-md bg-rose-600 px-2 text-xs font-medium text-white transition-colors hover:bg-rose-700 dark:bg-rose-500 dark:text-slate-950 dark:hover:bg-rose-400"
        >
          <Send className="h-3 w-3" strokeWidth={1.75} />
          <span>Send</span>
        </button>
        <button
          type="button"
          onClick={cancelRecording}
          title="Cancel recording"
          aria-label="Cancel recording"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-rose-600 transition-colors hover:bg-rose-100 dark:text-rose-300 dark:hover:bg-rose-900/50"
        >
          <X className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={startRecording}
      disabled={disabled}
      title="Record voice message"
      aria-label="Record voice message"
      className={cn(
        'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-foreground transition-colors hover:border-teal-500 hover:bg-teal-50 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-teal-950/50 dark:hover:text-teal-300',
        className,
      )}
    >
      <Mic className="h-4 w-4" strokeWidth={1.75} />
    </button>
  );
}
