'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  CheckSquare,
  History,
  Lock,
  MessageSquare,
  PhoneCall,
  ShieldAlert,
  Sparkles,
  Trash2,
  Video,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { AngleSilhouette } from '@/components/AngleSilhouette';
import { PatientCameraModal } from '@/components/PatientCameraModal';
import { usePortalToken } from '@/components/portal/PortalTokenContext';
import {
  JOURNEY_STEPS,
  getJourneyStepIndex,
} from '@/components/portal/portalData';
import {
  RED_FLAG_CANONICAL_LABELS,
  type RedFlagKey,
} from '@/components/portal/portalI18n';
import { clearPortalDraft, loadPortalDraft, savePortalDraft } from '@/lib/portalDraft';
import { submitPortalFollowUp } from '@/lib/api';
import { ANGLE_META, getAngleLabel, type DentalAngle } from '@/lib/types';
import { cn, formatDate, getPainMeta } from '@/lib/utils';

const RED_FLAG_KEYS: RedFlagKey[] = [
  'fever',
  'uncontrolled_bleeding',
  'trouble_swallowing_breathing',
  'spreading_swelling',
];

const CLINIC_EMERGENCY_PHONE = process.env.NEXT_PUBLIC_CLINIC_PHONE || '+212500000000';

interface SelectedAngleFile {
  file: File;
  previewUrl: string;
}

export default function PortalCheckInPage() {
  const {
    token,
    portal,
    setPortal,
    t,
    hasSession,
    latestFeedback,
    submittedSummary,
    setSubmittedSummary,
  } = usePortalToken();

  // Submit form state
  const [angleFiles, setAngleFiles] = useState<Record<string, SelectedAngleFile>>({});
  const [videoFile, setVideoFile] = useState<SelectedAngleFile | null>(null);
  const [showOptionalVideo, setShowOptionalVideo] = useState(false);
  const [painLevel, setPainLevel] = useState<number>(2);
  const [patientNote, setPatientNote] = useState('');
  const [selectedRedFlags, setSelectedRedFlags] = useState<RedFlagKey[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Guided live camera modal state
  const [cameraAngle, setCameraAngle] = useState<DentalAngle | null>(null);

  const progressTimerRef = useRef<number | null>(null);
  const draftHydratedRef = useRef(false);

  // Restore saved draft (photos, pain level, note) from IndexedDB on load/refresh
  useEffect(() => {
    if (!token) return;
    let active = true;
    draftHydratedRef.current = false;

    void loadPortalDraft(token).then((draft) => {
      if (!active) return;
      if (draft) {
        if (typeof draft.painLevel === 'number') setPainLevel(draft.painLevel);
        if (typeof draft.patientNote === 'string') setPatientNote(draft.patientNote);
        if (draft.angles && Object.keys(draft.angles).length > 0) {
          const restored: Record<string, SelectedAngleFile> = {};
          for (const [angle, file] of Object.entries(draft.angles)) {
            if (file instanceof Blob) {
              restored[angle] = { file, previewUrl: URL.createObjectURL(file) };
            }
          }
          setAngleFiles(restored);
        }
      }
      draftHydratedRef.current = true;
    });

    return () => {
      active = false;
    };
  }, [token]);

  // Persist draft automatically whenever photos, pain level, or note change
  useEffect(() => {
    if (!token || !draftHydratedRef.current || submittedSummary) return;
    const angles: Record<string, File> = {};
    for (const [angle, entry] of Object.entries(angleFiles)) {
      angles[angle] = entry.file;
    }
    const isEmpty = Object.keys(angles).length === 0 && !patientNote.trim() && painLevel === 2;
    if (isEmpty) {
      void clearPortalDraft(token);
      return;
    }
    void savePortalDraft({
      token,
      painLevel,
      patientNote,
      angles,
      updatedAt: Date.now(),
    });
  }, [token, angleFiles, painLevel, patientNote, submittedSummary]);

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      if (progressTimerRef.current) window.clearInterval(progressTimerRef.current);
      Object.values(angleFiles).forEach((entry) => URL.revokeObjectURL(entry.previewUrl));
      if (videoFile) URL.revokeObjectURL(videoFile.previewUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!portal) return null;

  const base = `/portal/${token}`;
  const requestedAngles: DentalAngle[] =
    portal.requestedAngles && portal.requestedAngles.length > 0
      ? portal.requestedAngles
      : ['frontal'];

  const capturedCount = requestedAngles.filter((angle) => Boolean(angleFiles[angle])).length;
  const missingAngles = requestedAngles.filter((angle) => !angleFiles[angle]);
  const missingVideo = Boolean(portal.requireVideo && !videoFile);
  const canSubmit = missingAngles.length === 0 && !missingVideo && !submitting;
  const painMeta = getPainMeta(painLevel);

  const stepIndex = getJourneyStepIndex(portal.status, Boolean(submittedSummary));
  const isNeedsRetake = portal.status === 'needs_retake' && !submittedSummary;

  const handleSetAngleFile = (angle: string, file: File) => {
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

  const handleSelectAngleFile = (angle: string, fileList: FileList | null) => {
    const file = fileList?.[0];
    if (!file) return;
    handleSetAngleFile(angle, file);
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

  const handleToggleSymptomChip = (chip: string) => {
    setPatientNote((prev) => {
      const trimmed = prev.trim();
      const parts = trimmed
        ? trimmed
            .split(/,\s*/)
            .map((p) => p.trim())
            .filter(Boolean)
        : [];
      const existsIdx = parts.findIndex((p) => p.toLowerCase() === chip.toLowerCase());
      if (existsIdx >= 0) {
        parts.splice(existsIdx, 1);
        return parts.join(', ');
      }
      return parts.length > 0 ? `${parts.join(', ')}, ${chip}` : chip;
    });
  };

  const handleToggleRedFlag = (key: RedFlagKey) => {
    setSelectedRedFlags((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !portal) return;

    const missingAnglesList = requestedAngles.filter((angle) => !angleFiles[angle]);
    const isVideoMissing = Boolean(portal.requireVideo && !videoFile);

    if (missingAnglesList.length > 0) {
      const missingLabels = missingAnglesList.map((a) => getAngleLabel(a)).join(', ');
      toast.error(
        `Please add all required photos before submitting (${missingAnglesList.length} remaining: ${missingLabels}).`,
      );
      return;
    }

    if (isVideoMissing) {
      toast.error('Please record or upload the required short video before submitting.');
      return;
    }

    const photoEntries = Object.entries(angleFiles);

    const formData = new FormData();
    const anglesMeta: string[] = [];

    photoEntries.forEach(([angle, entry]) => {
      formData.append('media', entry.file);
      anglesMeta.push(angle);
    });

    if (videoFile) {
      formData.append('media', videoFile.file);
    }

    formData.append('angles', JSON.stringify(anglesMeta));
    if (portal.painScaleRequired) {
      formData.append('painLevel', String(painLevel));
    }

    const trimmedNote = patientNote.trim();
    const redFlagTag =
      selectedRedFlags.length > 0
        ? `[URGENT RED FLAG] (${selectedRedFlags
            .map((k) => RED_FLAG_CANONICAL_LABELS[k])
            .join(', ')})`
        : '';
    const finalNote = redFlagTag
      ? trimmedNote
        ? `${redFlagTag} ${trimmedNote}`
        : redFlagTag
      : trimmedNote;

    if (finalNote) {
      formData.append('patientNote', finalNote);
    }

    try {
      setSubmitting(true);
      setUploadProgress(15);
      progressTimerRef.current = window.setInterval(() => {
        setUploadProgress((prev) => (prev < 88 ? prev + 11 : prev));
      }, 280);

      const res = await submitPortalFollowUp(token, formData);

      if (progressTimerRef.current) window.clearInterval(progressTimerRef.current);
      setUploadProgress(100);
      await clearPortalDraft(token);

      setSubmittedSummary({
        photoCount: photoEntries.length,
        hasVideo: Boolean(videoFile),
        painLevel: portal.painScaleRequired ? painLevel : null,
        note: finalNote,
      });
      if (res.submission) {
        setPortal((prev) =>
          prev
            ? {
                ...prev,
                status: res.status || prev.status,
                submissions: [...(prev.submissions || []), res.submission!],
              }
            : prev,
        );
      }
      toast.success('Thank you! Your follow-up has been sent.');
    } catch (err) {
      if (progressTimerRef.current) window.clearInterval(progressTimerRef.current);
      setUploadProgress(0);
      toast.error(err instanceof Error ? err.message : 'Upload failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const journeyLabels: Record<string, string> = {
    requested: t.journey.requested,
    sent: t.journey.sent,
    review: t.journey.review,
    done: t.journey.done,
  };

  return (
    <div className="space-y-5">
      {/* Calm Header Banner */}
      <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Link
                href={hasSession ? '/portal/dashboard' : `${base}/overview`}
                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                ← {t.checkIn.backToOverview}
              </Link>
              {portal.dueDate && (
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
                  {t.common.duePrefix(formatDate(portal.dueDate))}
                </span>
              )}
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {t.common.hiPrefix}, {portal.patientName.split(' ')[0]}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">{t.checkIn.subtitle}</p>
          </div>
          <div className="flex shrink-0 items-center gap-3 rounded-xl border border-border bg-background px-4 py-2.5 sm:flex-col sm:items-end sm:gap-0.5">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              {t.checkIn.photosReady}
            </span>
            <span className="text-xl font-semibold tabular-nums text-teal-700 dark:text-teal-400">
              {capturedCount}/{requestedAngles.length}
            </span>
          </div>
        </div>
      </div>

      {/* Recovery Journey Stepper */}
      <div className="rounded-2xl border border-border bg-surface px-4 py-3.5">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {t.journey.title}
          </p>
          <span
            className={cn(
              'text-[11px] font-semibold tabular-nums',
              portal.status === 'completed'
                ? 'text-emerald-600 dark:text-emerald-400'
                : isNeedsRetake
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-teal-700 dark:text-teal-300',
            )}
          >
            {portal.status === 'completed'
              ? t.common.allDone
              : isNeedsRetake
                ? t.common.retakeRequested
                : t.common.stepOf(Math.min(stepIndex + 1, 4), 4)}
          </span>
        </div>

        <div className="relative flex items-start justify-between">
          <div className="pointer-events-none absolute left-4 right-4 top-3.5 h-0.5 bg-surface-muted" />
          <div
            className={cn(
              'pointer-events-none absolute left-4 top-3.5 h-0.5 transition-all duration-500',
              portal.status === 'completed'
                ? 'bg-emerald-500'
                : isNeedsRetake
                  ? 'bg-amber-400'
                  : 'bg-teal-500',
            )}
            style={{
              width:
                stepIndex >= 4
                  ? 'calc(100% - 2rem)'
                  : `calc((100% - 2rem) * ${stepIndex / 3})`,
            }}
          />

          {JOURNEY_STEPS.map((step, idx) => {
            const isDone = idx < stepIndex;
            const isCurrent = idx === stepIndex && stepIndex < 4;
            const isRetakeStep = isNeedsRetake && idx === 1;
            return (
              <div key={step.key} className="relative z-10 flex flex-col items-center gap-1.5">
                <div
                  className={cn(
                    'flex h-7 w-7 items-center justify-center rounded-full border-2 text-[11px] font-semibold tabular-nums transition-all',
                    isDone
                      ? portal.status === 'completed'
                        ? 'border-emerald-500 bg-emerald-500 text-white'
                        : 'border-teal-500 bg-teal-500 text-white'
                      : isRetakeStep
                        ? 'border-amber-500 bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                        : isCurrent
                          ? 'border-teal-700 bg-teal-700/10 text-teal-800 dark:border-teal-500 dark:bg-teal-500/15 dark:text-teal-300'
                          : 'border-border bg-surface text-muted-foreground',
                  )}
                >
                  {isDone ? <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} /> : idx + 1}
                </div>
                <span
                  className={cn(
                    'text-[10px] font-medium',
                    isDone
                      ? 'text-foreground'
                      : isRetakeStep
                        ? 'text-amber-700 dark:text-amber-300'
                        : isCurrent
                          ? 'text-teal-700 dark:text-teal-300'
                          : 'text-muted-foreground',
                  )}
                >
                  {isRetakeStep ? t.common.retakeShort : journeyLabels[step.key] || step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main check-in content */}
      {submittedSummary ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-2xl border border-teal-200 bg-surface p-7 text-center dark:border-teal-800/70"
        >
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950">
            <CheckCircle2 className="h-8 w-8" strokeWidth={1.75} />
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
            {t.checkIn.receivedSafely}
          </span>
          <h2 className="mt-3 text-xl font-semibold tracking-tight text-foreground">
            {t.checkIn.thankYouTitle(portal.patientName.split(' ')[0])}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">{t.checkIn.thankYouSubtitle}</p>

          <div className="mt-5 space-y-2 rounded-xl border border-border bg-surface-muted/40 p-4 text-start text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">{t.checkIn.photosUploaded}</span>
              <span className="font-semibold tabular-nums text-foreground">
                {submittedSummary.photoCount}
              </span>
            </div>
            {submittedSummary.hasVideo && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{t.checkIn.videoClip}</span>
                <span className="font-semibold text-teal-700 dark:text-teal-300">
                  {t.checkIn.included}
                </span>
              </div>
            )}
            {submittedSummary.painLevel !== null && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{t.checkIn.painLevel}</span>
                <span className="font-semibold tabular-nums text-foreground">
                  {submittedSummary.painLevel}/10 {getPainMeta(submittedSummary.painLevel).emoji}
                </span>
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Link href={`${base}/care`} className="flex-1">
              <Button type="button" variant="outline" className="w-full">
                {t.checkIn.careChecklistBtn}
              </Button>
            </Link>
            <Link href={`${base}/history`} className="flex-1">
              <Button type="button" variant="teal" className="w-full">
                {t.checkIn.viewHistoryBtn}
              </Button>
            </Link>
          </div>
        </motion.div>
      ) : portal.status === 'photos_received' ? (
        <div className="rounded-2xl border border-border bg-surface p-7 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-muted text-teal-700 dark:text-teal-400">
            <Lock className="h-7 w-7" strokeWidth={1.75} />
          </div>
          <h2 className="text-xl font-semibold text-foreground">{t.checkIn.lockedTitle}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {t.checkIn.lockedSubtitle}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <Link href={`${base}/history`}>
              <Button type="button" variant="outline">
                <History className="h-4 w-4" strokeWidth={1.75} />
                {t.checkIn.viewSubmittedPhotos}
              </Button>
            </Link>
            <Link href={`${base}/care`}>
              <Button type="button" variant="outline">
                <CheckSquare className="h-4 w-4" strokeWidth={1.75} />
                {t.checkIn.careChecklistBtn}
              </Button>
            </Link>
            <Link href={`${base}/messages`}>
              <Button type="button" variant="teal">
                <MessageSquare className="h-4 w-4" strokeWidth={1.75} />
                {t.checkIn.messageDentist}
              </Button>
            </Link>
          </div>
        </div>
      ) : portal.status === 'completed' ? (
        <div className="rounded-2xl border border-emerald-200 bg-surface p-7 text-center dark:border-emerald-800/70">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <CheckCircle2 className="h-8 w-8" strokeWidth={1.75} />
          </div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            {t.checkIn.completedTitle}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">{t.checkIn.completedSubtitle}</p>
          {latestFeedback && (
            <div className="mt-5 rounded-xl border border-emerald-200/70 bg-emerald-50/60 p-4 text-start text-sm dark:border-emerald-800/60 dark:bg-emerald-950/40">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                {t.checkIn.dentistNoteLabel}
              </p>
              <p className="text-foreground">{latestFeedback.message}</p>
            </div>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <Link href={`${base}/history`}>
              <Button type="button" variant="outline">
                <History className="h-4 w-4" strokeWidth={1.75} />
                {t.checkIn.viewHistoryBtn}
              </Button>
            </Link>
            <Link href={`${base}/messages`}>
              <Button type="button" variant="teal">
                <MessageSquare className="h-4 w-4" strokeWidth={1.75} />
                {t.checkIn.messageDentist}
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {portal.status === 'needs_retake' && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-700/70 dark:bg-amber-950/40">
              <div className="flex items-start gap-3">
                <AlertTriangle
                  className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400"
                  strokeWidth={1.75}
                />
                <div>
                  <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                    {t.checkIn.retakeBannerTitle}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-amber-800 dark:text-amber-200/90">
                    {latestFeedback?.message || t.checkIn.retakeBannerFallback}
                  </p>
                </div>
              </div>
            </div>
          )}

          {portal.instructions && (
            <div className="rounded-2xl border border-border bg-surface-muted/40 p-4">
              <p className="mb-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                {t.checkIn.clinicInstructions}
              </p>
              <p className="text-sm leading-relaxed text-foreground">{portal.instructions}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-semibold text-foreground">{t.checkIn.guidedPhotos}</h2>
              <span className="text-xs font-medium tabular-nums text-teal-700 dark:text-teal-300">
                {t.checkIn.readyCount(capturedCount, requestedAngles.length)}
              </span>
            </div>

            {requestedAngles.map((angle) => {
              const meta = ANGLE_META[angle];
              const localizedAngle = t.checkIn.angles[angle];
              const angleLabel = localizedAngle?.label || (meta ? meta.label : getAngleLabel(angle));
              const angleTip = localizedAngle?.tip || meta?.tip || 'Take a clear, well-lit photo of this area.';
              const selected = angleFiles[angle];

              return (
                <div
                  key={angle}
                  className={cn(
                    'overflow-hidden rounded-2xl border bg-surface p-4 transition-colors',
                    selected ? 'border-teal-500/70 dark:border-teal-500/60' : 'border-border',
                  )}
                >
                  <div className="flex items-center gap-4">
                    {selected ? (
                      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-teal-200 bg-slate-950/5">
                        <img
                          src={selected.previewUrl}
                          alt={angleLabel}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-muted/50">
                        <AngleSilhouette angle={angle} className="h-16 w-16" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-foreground">{angleLabel}</h3>
                        {selected && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700 dark:bg-teal-950/70 dark:text-teal-300">
                            <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} />
                            {t.checkIn.addedBadge}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {angleTip}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setCameraAngle(angle)}
                          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
                        >
                          <Camera className="h-3.5 w-3.5" strokeWidth={1.75} />
                          {selected ? t.checkIn.retakeGuided : t.checkIn.guidedCamera}
                        </button>

                        <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted">
                          {selected ? t.checkIn.replaceFile : t.checkIn.takeUploadPhoto}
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
                            <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Video upload card */}
            {portal.requireVideo || showOptionalVideo ? (
              <div className="rounded-2xl border border-border bg-surface p-4">
                <div className="flex items-start gap-2.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-teal-700 dark:text-teal-400">
                    <Video className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      {t.checkIn.videoTitle} {portal.requireVideo ? '' : t.checkIn.optionalTag}
                    </h3>
                    <p className="text-xs text-muted-foreground">{t.checkIn.videoTip}</p>
                  </div>
                </div>

                {videoFile && (
                  <div className="mt-3 overflow-hidden rounded-xl border border-border bg-slate-950">
                    <video src={videoFile.previewUrl} controls className="max-h-52 w-full" />
                  </div>
                )}

                <div className="mt-3 flex items-center gap-2">
                  <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950">
                    <Video className="h-3.5 w-3.5" strokeWidth={1.75} />
                    {videoFile ? t.checkIn.replaceVideo : t.checkIn.recordUploadVideo}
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
                      <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowOptionalVideo(true)}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-surface px-4 py-3 text-xs font-medium text-muted-foreground transition-colors hover:border-teal-500 hover:text-teal-700 dark:hover:text-teal-300"
              >
                <Video className="h-4 w-4" strokeWidth={1.75} />
                {t.checkIn.addOptionalVideo}
              </button>
            )}

            {/* Pain Level Slider */}
            {portal.painScaleRequired && (
              <div className="rounded-2xl border border-border bg-surface p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-foreground">
                    {t.checkIn.currentPainLevel}
                  </h2>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums',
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
                  className="pain-slider w-full"
                  style={{
                    background:
                      'linear-gradient(to right, #10b981 0%, #14b8a6 30%, #f59e0b 55%, #f97316 80%, #f43f5e 100%)',
                  }}
                  aria-label="Pain level from 1 to 10"
                />

                <div className="mt-2 flex items-center justify-between text-[11px] font-medium text-muted-foreground">
                  <span>{t.checkIn.painLow}</span>
                  <span>{t.checkIn.painMid}</span>
                  <span>{t.checkIn.painHigh}</span>
                </div>
              </div>
            )}

            {/* Emergency Red-Flag Symptom Triage */}
            <div className="rounded-2xl border border-border bg-surface p-5">
              <div className="mb-1 flex items-center gap-2">
                <ShieldAlert
                  className={cn(
                    'h-4 w-4 shrink-0',
                    selectedRedFlags.length > 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-muted-foreground',
                  )}
                  strokeWidth={1.75}
                />
                <h2 className="text-sm font-semibold text-foreground">{t.redFlag.sectionTitle}</h2>
              </div>
              <p className="mb-3 text-[11px] text-muted-foreground">{t.redFlag.sectionHint}</p>

              <div className="flex flex-wrap gap-1.5">
                {RED_FLAG_KEYS.map((key) => {
                  const active = selectedRedFlags.includes(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleToggleRedFlag(key)}
                      aria-pressed={active}
                      className={cn(
                        'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                        active
                          ? 'border-rose-500 bg-rose-50 text-rose-800 dark:border-rose-500 dark:bg-rose-950/60 dark:text-rose-200'
                          : 'border-border bg-surface-muted/40 text-muted-foreground hover:border-rose-400 hover:text-rose-700 dark:hover:text-rose-300',
                      )}
                    >
                      {active ? '⚠ ' : '+ '}
                      {t.redFlag.chips[key]}
                    </button>
                  );
                })}
              </div>

              {selectedRedFlags.length > 0 && (
                <div
                  role="alert"
                  className="mt-4 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-rose-900 dark:border-rose-800/80 dark:bg-rose-950/50 dark:text-rose-100"
                >
                  <div className="flex items-start gap-3">
                    <AlertTriangle
                      className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400"
                      strokeWidth={1.75}
                    />
                    <div className="min-w-0 flex-1 space-y-2">
                      <p className="text-sm font-semibold">{t.redFlag.warningTitle}</p>
                      <p className="text-xs leading-relaxed text-rose-800 dark:text-rose-200">
                        {t.redFlag.warningBody}
                      </p>
                      <p className="text-xs font-medium text-rose-900 dark:text-rose-100">
                        {t.redFlag.selectedPrefix}{' '}
                        {selectedRedFlags.map((k) => t.redFlag.chips[k]).join(', ')}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <a
                          href={`tel:${CLINIC_EMERGENCY_PHONE}`}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-rose-700 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-rose-800 dark:bg-rose-600 dark:hover:bg-rose-500"
                        >
                          <PhoneCall className="h-3.5 w-3.5" strokeWidth={1.75} />
                          {t.redFlag.callNow}
                        </a>
                      </div>
                      <p className="text-[11px] leading-relaxed text-rose-800/90 dark:text-rose-200/85">
                        {t.redFlag.emergencyNote}
                      </p>
                      <p className="text-[11px] font-medium text-rose-700 dark:text-rose-300">
                        {t.redFlag.autoTagNote}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Symptom note */}
            <div className="rounded-2xl border border-border bg-surface p-5">
              <label className="mb-2 block text-sm font-semibold text-foreground">
                {t.checkIn.symptomsQuestion}{' '}
                <span className="font-normal text-muted-foreground">{t.checkIn.optionalParen}</span>
              </label>
              <p className="mb-2 text-[11px] text-muted-foreground">{t.checkIn.symptomTapHint}</p>
              <div className="mb-3 flex flex-wrap gap-1.5">
                {t.checkIn.symptomChips.map((chip) => {
                  const active = patientNote
                    .toLowerCase()
                    .split(/,\s*/)
                    .map((p) => p.trim())
                    .includes(chip.toLowerCase());
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleToggleSymptomChip(chip)}
                      className={cn(
                        'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                        active
                          ? 'border-teal-600 bg-teal-50 text-teal-800 dark:border-teal-500 dark:bg-teal-950/60 dark:text-teal-300'
                          : 'border-border bg-surface-muted/40 text-muted-foreground hover:border-teal-400 hover:text-foreground',
                      )}
                    >
                      {active ? '✓ ' : '+ '}
                      {chip}
                    </button>
                  );
                })}
              </div>
              <Textarea
                value={patientNote}
                onChange={(e) => setPatientNote(e.target.value)}
                rows={3}
                placeholder={t.checkIn.notePlaceholder}
              />
            </div>

            {submitting && (
              <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4 dark:border-teal-800/70 dark:bg-teal-950/40">
                <div className="mb-2 flex items-center justify-between text-xs font-medium text-teal-800 dark:text-teal-200">
                  <span>{t.checkIn.uploadingStatus}</span>
                  <span className="tabular-nums">{uploadProgress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-teal-200/60 dark:bg-teal-900">
                  <div
                    className="h-full rounded-full bg-teal-700 transition-all duration-300 dark:bg-teal-400"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {(missingAngles.length > 0 || missingVideo) && (
              <div className="rounded-2xl border border-amber-300/80 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                    strokeWidth={1.75}
                  />
                  <div className="space-y-0.5">
                    <p className="font-semibold tabular-nums">
                      {t.checkIn.allPhotosRequired(capturedCount, requestedAngles.length)}
                    </p>
                    {missingAngles.length > 0 && (
                      <p className="text-amber-800/90 dark:text-amber-200/85">
                        {t.checkIn.missingPrefix}{' '}
                        {missingAngles
                          .map((a) => t.checkIn.angles[a]?.label || getAngleLabel(a))
                          .join(', ')}
                      </p>
                    )}
                    {missingVideo && (
                      <p className="text-amber-800/90 dark:text-amber-200/85">
                        {t.checkIn.missingVideo}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            <Button
              type="submit"
              variant="teal"
              size="lg"
              loading={submitting}
              disabled={!canSubmit}
              className="h-14 w-full rounded-2xl text-base font-semibold disabled:cursor-not-allowed disabled:opacity-55"
            >
              {submitting
                ? t.checkIn.sendingBtn
                : missingAngles.length > 0
                  ? t.checkIn.addRemainingPhotos(missingAngles.length)
                  : missingVideo
                    ? t.checkIn.addRequiredVideo
                    : t.checkIn.submitBtn}
            </Button>
          </form>
        </div>
      )}

      {/* In-browser guided camera modal */}
      <PatientCameraModal
        open={Boolean(cameraAngle)}
        angle={cameraAngle || 'frontal'}
        onClose={() => setCameraAngle(null)}
        onCapture={(file) => {
          if (cameraAngle) {
            handleSetAngleFile(cameraAngle, file);
            toast.success(`${getAngleLabel(cameraAngle)} photo captured`);
          }
        }}
      />
    </div>
  );
}
