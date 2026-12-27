'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  HeartPulse,
  Loader2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Video,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { AngleSilhouette } from '@/components/AngleSilhouette';
import { getPortalFollowUp, submitPortalFollowUp } from '@/lib/api';
import { ANGLE_META, getAngleLabel, type DentalAngle, type PortalFollowUp } from '@/lib/types';
import { cn, formatDate, getPainMeta } from '@/lib/utils';

interface SelectedAngleFile {
  file: File;
  previewUrl: string;
}

export default function PatientPortalPage() {
  const params = useParams<{ token: string }>();
  const token = params?.token;

  const [portal, setPortal] = useState<PortalFollowUp | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [angleFiles, setAngleFiles] = useState<Record<string, SelectedAngleFile>>({});
  const [videoFile, setVideoFile] = useState<SelectedAngleFile | null>(null);
  const [showOptionalVideo, setShowOptionalVideo] = useState(false);
  const [painLevel, setPainLevel] = useState<number>(2);
  const [patientNote, setPatientNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submittedSummary, setSubmittedSummary] = useState<{
    photoCount: number;
    hasVideo: boolean;
    painLevel: number | null;
    note: string;
  } | null>(null);

  const progressTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!token) return;
      try {
        setLoading(true);
        const data = await getPortalFollowUp(token);
        if (active) {
          setPortal(data);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'This follow-up link is invalid or has expired.',
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [token]);

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      if (progressTimerRef.current) window.clearInterval(progressTimerRef.current);
      Object.values(angleFiles).forEach((entry) => URL.revokeObjectURL(entry.previewUrl));
      if (videoFile) URL.revokeObjectURL(videoFile.previewUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectAngleFile = (angle: string, fileList: FileList | null) => {
    const file = fileList?.[0];
    if (!file) return;
    setAngleFiles((prev) => {
      if (prev[angle]) {
        URL.revokeObjectURL(prev[angle].previewUrl);
      }
      return {
        ...prev,
        [angle]: {
          file,
          previewUrl: URL.createObjectURL(file),
        },
      };
    });
  };

  const handleRemoveAngleFile = (angle: string) => {
    setAngleFiles((prev) => {
      const next = { ...prev };
      if (next[angle]) {
        URL.revokeObjectURL(next[angle].previewUrl);
        delete next[angle];
      }
      return next;
    });
  };

  const handleSelectVideo = (fileList: FileList | null) => {
    const file = fileList?.[0];
    if (!file) return;
    if (videoFile) URL.revokeObjectURL(videoFile.previewUrl);
    setVideoFile({
      file,
      previewUrl: URL.createObjectURL(file),
    });
  };

  const handleRemoveVideo = () => {
    if (videoFile) URL.revokeObjectURL(videoFile.previewUrl);
    setVideoFile(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !portal) return;

    const photoEntries = Object.entries(angleFiles);
    if (photoEntries.length === 0 && !videoFile) {
      toast.error('Please capture or upload at least one photo before submitting.');
      return;
    }

    const formData = new FormData();
    const anglesMeta: string[] = [];

    photoEntries.forEach(([angle, entry]) => {
      formData.append('photos', entry.file);
      anglesMeta.push(angle);
    });

    if (videoFile) {
      formData.append('video', videoFile.file);
    }

    formData.append('angles', JSON.stringify(anglesMeta));
    if (portal.painScaleRequired) {
      formData.append('painLevel', String(painLevel));
    }
    if (patientNote.trim()) {
      formData.append('patientNote', patientNote.trim());
    }

    try {
      setSubmitting(true);
      setUploadProgress(15);
      progressTimerRef.current = window.setInterval(() => {
        setUploadProgress((prev) => (prev < 88 ? prev + 11 : prev));
      }, 280);

      await submitPortalFollowUp(token, formData);

      if (progressTimerRef.current) window.clearInterval(progressTimerRef.current);
      setUploadProgress(100);

      setSubmittedSummary({
        photoCount: photoEntries.length,
        hasVideo: Boolean(videoFile),
        painLevel: portal.painScaleRequired ? painLevel : null,
        note: patientNote.trim(),
      });
      toast.success('Thank you! Your follow-up has been sent.');
    } catch (err) {
      if (progressTimerRef.current) window.clearInterval(progressTimerRef.current);
      setUploadProgress(0);
      toast.error(err instanceof Error ? err.message : 'Upload failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const painMeta = getPainMeta(painLevel);

  if (loading) {
    return (
      <div className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-6 py-12 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600 dark:text-teal-400" />
        <p className="mt-3 text-sm font-medium text-muted-foreground">
          Preparing your secure follow-up…
        </p>
      </div>
    );
  }

  if (error || !portal) {
    return (
      <div className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-6 py-12 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-bold text-foreground">Link unavailable</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {error || 'This follow-up link is invalid or has expired. Please contact your dental clinic for a new link.'}
        </p>
      </div>
    );
  }

  // Celebratory submission confirmation screen
  if (submittedSummary) {
    return (
      <div className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-5 py-12">
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="w-full rounded-3xl border border-teal-200 bg-surface p-7 text-center shadow-elevated dark:border-teal-800/70"
        >
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-sky-500 text-white shadow-soft">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
            <Sparkles className="h-3.5 w-3.5" />
            Received safely
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-foreground">
            Thank you, {portal.patientName.split(' ')[0]}!
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Your dentist has received your remote follow-up and will review it shortly. You can safely close this page.
          </p>

          <div className="mt-6 space-y-2 rounded-2xl border border-border bg-surface-muted/40 p-4 text-left text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Photos uploaded</span>
              <span className="font-semibold text-foreground">{submittedSummary.photoCount}</span>
            </div>
            {submittedSummary.hasVideo && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Video clip</span>
                <span className="font-semibold text-teal-700 dark:text-teal-300">Included</span>
              </div>
            )}
            {submittedSummary.painLevel !== null && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Pain level</span>
                <span className="font-semibold text-foreground">
                  {submittedSummary.painLevel}/10 {getPainMeta(submittedSummary.painLevel).emoji}
                </span>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    );
  }

  // Completed state screen
  if (portal.status === 'completed') {
    return (
      <div className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-5 py-12">
        <div className="w-full rounded-3xl border border-emerald-200 bg-surface p-7 text-center shadow-card dark:border-emerald-800/70">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Follow-Up Completed
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Great news, {portal.patientName.split(' ')[0]}! Your dentist has reviewed your photos and marked this follow-up as complete.
          </p>
          {portal.dentistFeedback && portal.dentistFeedback.length > 0 && (
            <div className="mt-5 rounded-2xl border border-emerald-200/70 bg-emerald-50/60 p-4 text-left text-sm dark:border-emerald-800/60 dark:bg-emerald-950/40">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                Note from your dentist
              </p>
              <p className="text-foreground">
                {portal.dentistFeedback[portal.dentistFeedback.length - 1].message}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  const latestFeedback =
    portal.dentistFeedback && portal.dentistFeedback.length > 0
      ? portal.dentistFeedback[portal.dentistFeedback.length - 1]
      : null;

  const requestedAngles: DentalAngle[] =
    portal.requestedAngles && portal.requestedAngles.length > 0
      ? portal.requestedAngles
      : ['frontal'];

  const capturedCount = Object.keys(angleFiles).length;

  return (
    <div className="min-h-screen bg-background pb-12">
      <div className="mx-auto max-w-lg px-4 pt-6">
        {/* Ultra-clean minimal header */}
        <header className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-teal-500 text-white shadow-sm">
              <HeartPulse className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-foreground">Dental Follow-Up</p>
              <p className="text-[11px] text-muted-foreground">Private & Secure</p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full border border-teal-200/80 bg-teal-50 px-2.5 py-1 text-[11px] font-medium text-teal-700 dark:border-teal-800/70 dark:bg-teal-950/60 dark:text-teal-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            No login
          </span>
        </header>

        {/* Greeting & Instructions */}
        <div className="mb-5">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Hi, {portal.patientName.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Please share the quick photos below so your dentist can check your recovery.
          </p>
          {portal.dueDate && (
            <p className="mt-1.5 text-xs font-medium text-sky-700 dark:text-sky-300">
              Requested by {formatDate(portal.dueDate)}
            </p>
          )}
        </div>

        {/* Retake feedback highlight */}
        {portal.status === 'needs_retake' && (
          <div className="mb-5 rounded-2xl border border-amber-300 bg-amber-50 p-4 shadow-sm dark:border-amber-700/70 dark:bg-amber-950/40">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
              <div>
                <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                  Your dentist requested a quick retake
                </p>
                <p className="mt-1 text-sm leading-relaxed text-amber-800 dark:text-amber-200/90">
                  {latestFeedback?.message ||
                    'Please retake the requested photos in bright, even lighting so we can see clearly.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Clinic Instructions */}
        {portal.instructions && (
          <div className="mb-6 rounded-2xl border border-sky-200/80 bg-sky-50/70 p-4 dark:border-sky-800/70 dark:bg-sky-950/40">
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-300">
              Clinic Instructions
            </p>
            <p className="text-sm leading-relaxed text-foreground">{portal.instructions}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Guided angle capture cards */}
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-semibold text-foreground">Guided Photos</h2>
            <span className="text-xs font-medium text-teal-700 dark:text-teal-300">
              {capturedCount} / {requestedAngles.length} ready
            </span>
          </div>

          {requestedAngles.map((angle) => {
            const meta = ANGLE_META[angle];
            const selected = angleFiles[angle];

            return (
              <div
                key={angle}
                className={cn(
                  'overflow-hidden rounded-2xl border bg-surface p-4 shadow-sm transition-all',
                  selected
                    ? 'border-teal-400 dark:border-teal-600'
                    : 'border-border',
                )}
              >
                <div className="flex items-center gap-4">
                  {/* Visual SVG guide or thumbnail */}
                  {selected ? (
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-teal-200 bg-slate-950/5">
                      <img
                        src={selected.previewUrl}
                        alt={getAngleLabel(angle)}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-sky-100 bg-sky-50/60 dark:border-sky-900 dark:bg-sky-950/40">
                      <AngleSilhouette angle={angle} className="h-16 w-16" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-foreground">
                        {meta ? meta.label : getAngleLabel(angle)}
                      </h3>
                      {selected && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700 dark:bg-teal-950/70 dark:text-teal-300">
                          <CheckCircle2 className="h-3 w-3" />
                          Added
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {meta?.tip || 'Take a clear, well-lit photo of this area.'}
                    </p>

                    <div className="mt-3 flex items-center gap-2">
                      <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-sky-700 active:scale-[0.99] dark:bg-sky-500 dark:text-slate-950">
                        <Camera className="h-3.5 w-3.5" />
                        {selected ? 'Retake Photo' : 'Take / Upload Photo'}
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          className="sr-only"
                          onChange={(e) => {
                            handleSelectAngleFile(angle, e.target.files);
                            e.target.value = '';
                          }}
                        />
                      </label>

                      {selected && (
                        <button
                          type="button"
                          onClick={() => handleRemoveAngleFile(angle)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border text-rose-500 transition-colors hover:bg-rose-50 dark:hover:bg-rose-950/50"
                          aria-label={`Remove ${getAngleLabel(angle)} photo`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Video upload card (always shown if required, or toggleable if optional) */}
          {portal.requireVideo || showOptionalVideo ? (
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400">
                    <Video className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      Short Video Clip {portal.requireVideo ? '' : '(Optional)'}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      A 5–10 second clip helps show jaw movement or areas hard to photograph.
                    </p>
                  </div>
                </div>
              </div>

              {videoFile && (
                <div className="mt-3 overflow-hidden rounded-xl border border-border bg-slate-950">
                  <video src={videoFile.previewUrl} controls className="max-h-52 w-full" />
                </div>
              )}

              <div className="mt-3 flex items-center gap-2">
                <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950">
                  <Video className="h-3.5 w-3.5" />
                  {videoFile ? 'Replace Video' : 'Record / Upload Video'}
                  <input
                    type="file"
                    accept="video/*"
                    capture="environment"
                    className="sr-only"
                    onChange={(e) => {
                      handleSelectVideo(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>

                {videoFile && (
                  <button
                    type="button"
                    onClick={handleRemoveVideo}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                    aria-label="Remove video"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowOptionalVideo(true)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-surface/60 px-4 py-3 text-xs font-medium text-muted-foreground transition-colors hover:border-teal-400 hover:text-teal-700 dark:hover:text-teal-300"
            >
              <Video className="h-4 w-4" />
              Add an optional short video clip
            </button>
          )}

          {/* Pain Level 1-10 Slider */}
          {portal.painScaleRequired && (
            <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                  Current Pain Level
                </h2>
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                    painMeta.bgClass,
                    painMeta.colorClass,
                    painMeta.borderClass,
                  )}
                >
                  <span className="text-sm leading-none">{painMeta.emoji}</span>
                  {painLevel}/10 · {painMeta.label}
                </span>
              </div>

              <input
                type="range"
                min={1}
                max={10}
                step={1}
                value={painLevel}
                onChange={(e) => setPainLevel(Number(e.target.value))}
                className={cn(
                  'pain-slider w-full',
                  painLevel <= 2
                    ? 'text-emerald-500'
                    : painLevel <= 4
                      ? 'text-teal-500'
                      : painLevel <= 6
                        ? 'text-amber-500'
                        : painLevel <= 8
                          ? 'text-orange-500'
                          : 'text-rose-500',
                )}
                style={{
                  background:
                    'linear-gradient(to right, #10b981 0%, #14b8a6 30%, #f59e0b 55%, #f97316 80%, #f43f5e 100%)',
                }}
                aria-label="Pain level from 1 to 10"
              />

              <div className="mt-2 flex items-center justify-between text-[11px] font-medium text-muted-foreground">
                <span>1 — No pain</span>
                <span>5 — Moderate</span>
                <span>10 — Severe</span>
              </div>
            </div>
          )}

          {/* Symptom note */}
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
            <label className="mb-2 block text-sm font-semibold text-foreground">
              Any symptoms or questions?{' '}
              <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <Textarea
              value={patientNote}
              onChange={(e) => setPatientNote(e.target.value)}
              rows={3}
              placeholder="Mention any swelling, sensitivity to cold, loose sutures, or anything you'd like your dentist to know..."
            />
          </div>

          {/* Upload progress indicator */}
          {submitting && (
            <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4 dark:border-teal-800/70 dark:bg-teal-950/40">
              <div className="mb-2 flex items-center justify-between text-xs font-medium text-teal-800 dark:text-teal-200">
                <span>Uploading securely to your clinic…</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-teal-200/60 dark:bg-teal-900">
                <div
                  className="h-full rounded-full bg-teal-600 transition-all duration-300 dark:bg-teal-400"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Submit button */}
          <Button
            type="submit"
            variant="teal"
            size="lg"
            loading={submitting}
            className="h-14 w-full rounded-2xl text-base font-semibold shadow-soft"
          >
            {submitting ? 'Sending Follow-Up…' : 'Submit Follow-Up'}
          </Button>
        </form>
      </div>
    </div>
  );
}
