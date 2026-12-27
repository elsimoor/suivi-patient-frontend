'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  RefreshCw,
  RotateCcw,
  Send,
  Smartphone,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/StatusBadge';
import { ComparisonViewer } from '@/components/ComparisonViewer';
import {
  deleteFollowUp,
  getFollowUp,
  getMediaUrl,
  regenerateFollowUpLink,
  updateFollowUpStatus,
} from '@/lib/api';
import { getAngleLabel, type FollowUp, type FeedbackAction } from '@/lib/types';
import {
  buildMagicPortalUrl,
  buildSmsUrl,
  buildWhatsAppUrl,
  cn,
  formatBytes,
  formatDate,
  getPainMeta,
} from '@/lib/utils';

export default function FollowUpDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id;

  const [followUp, setFollowUp] = useState<FollowUp | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Dentist Action Panel
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [updatedInstructions, setUpdatedInstructions] = useState('');
  const [actionLoading, setActionLoading] = useState<FeedbackAction | null>(null);

  // Lightbox state
  const [lightbox, setLightbox] = useState<{ url: string; label: string } | null>(null);

  const loadFollowUp = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const data = await getFollowUp(id);
      setFollowUp(data);
      setUpdatedInstructions(data.instructions || '');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load follow-up');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadFollowUp();
  }, [loadFollowUp]);

  const magicUrl = followUp
    ? buildMagicPortalUrl(followUp.magicToken, followUp.magicLink)
    : '';

  const handleCopy = async () => {
    if (!magicUrl) return;
    try {
      await navigator.clipboard.writeText(magicUrl);
      setCopied(true);
      toast.success('Magic link copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy link');
    }
  };

  const handleRegenerate = async () => {
    if (!followUp) return;
    try {
      setRegenerating(true);
      const res = await regenerateFollowUpLink(followUp._id);
      if (res.followUp) {
        setFollowUp(res.followUp);
      } else {
        setFollowUp((prev) =>
          prev
            ? {
                ...prev,
                magicToken: res.magicToken ?? prev.magicToken,
                magicLink: res.magicLink ?? prev.magicLink,
                magicTokenExpiresAt: res.expiresAt ?? prev.magicTokenExpiresAt,
              }
            : prev,
        );
      }
      toast.success('Fresh magic link generated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not regenerate link');
    } finally {
      setRegenerating(false);
    }
  };

  const handleAction = async (action: FeedbackAction) => {
    if (!followUp) return;
    const message = feedbackMessage.trim();

    if (action === 'comment' && !message) {
      toast.error('Please write a comment before sending');
      return;
    }

    const nextStatus =
      action === 'needs_retake'
        ? 'needs_retake'
        : action === 'completed'
          ? 'completed'
          : followUp.status;

    try {
      setActionLoading(action);
      const updated = await updateFollowUpStatus(followUp._id, {
        status: nextStatus,
        action,
        message:
          message ||
          (action === 'needs_retake'
            ? 'Please retake the requested photos in brighter lighting.'
            : action === 'completed'
              ? 'Follow-up reviewed and marked as completed.'
              : undefined),
        instructions:
          action === 'needs_retake' && updatedInstructions.trim()
            ? updatedInstructions.trim()
            : undefined,
      });
      setFollowUp(updated);
      setFeedbackMessage('');
      toast.success(
        action === 'needs_retake'
          ? 'Retake requested — patient portal updated'
          : action === 'completed'
            ? 'Follow-up marked as completed'
            : 'Comment added to follow-up',
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async () => {
    if (!followUp) return;
    const confirmed = window.confirm(
      `Delete follow-up for ${followUp.patientName}? This cannot be undone.`,
    );
    if (!confirmed) return;

    try {
      setDeleting(true);
      await deleteFollowUp(followUp._id);
      toast.success('Follow-up deleted');
      router.push('/');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete follow-up');
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-32 w-full rounded-2xl" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-96 rounded-2xl lg:col-span-2" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!followUp) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="text-xl font-bold text-foreground">Follow-up not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This follow-up record may have been deleted or the link is invalid.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex h-10 items-center gap-2 rounded-xl bg-sky-600 px-4 text-sm font-medium text-white hover:bg-sky-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const sortedSubmissions = [...(followUp.submissions || [])].sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
  );

  const sortedFeedback = [...(followUp.dentistFeedback || [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Top breadcrumb */}
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleDelete}
          loading={deleting}
          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/50"
        >
          <Trash2 className="h-4 w-4" />
          Delete
        </Button>
      </div>

      {/* Patient Header & Magic Link Bar */}
      <Card className="overflow-hidden">
        <div className="p-5 sm:p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                  {followUp.patientName}
                </h1>
                <StatusBadge status={followUp.status} />
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                {followUp.patientPhone && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5" />
                    {followUp.patientPhone}
                  </span>
                )}
                {followUp.patientEmail && (
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" />
                    {followUp.patientEmail}
                  </span>
                )}
                {followUp.dueDate && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    Due {formatDate(followUp.dueDate)}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  Created {formatDate(followUp.createdAt, true)}
                </span>
              </div>

              {/* Requested angles */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(followUp.requestedAngles || []).map((angle) => (
                  <span
                    key={angle}
                    className="rounded-full border border-sky-200/70 bg-sky-50 px-2.5 py-0.5 text-[11px] font-medium text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-300"
                  >
                    {getAngleLabel(angle)}
                  </span>
                ))}
                {followUp.requireVideo && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-teal-200/70 bg-teal-50 px-2.5 py-0.5 text-[11px] font-medium text-teal-700 dark:border-teal-800/70 dark:bg-teal-950/50 dark:text-teal-300">
                    <Video className="h-3 w-3" />
                    Video requested
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Magic Link Bar */}
        <div className="border-t border-border bg-surface-muted/40 px-5 py-3.5 sm:px-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="shrink-0 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Magic Link
              </span>
              <Input readOnly value={magicUrl} className="h-9 font-mono text-xs" />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" size="sm" variant={copied ? 'teal' : 'primary'} onClick={handleCopy}>
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy Link'}
              </Button>

              <a
                href={buildWhatsAppUrl(followUp.patientPhone, followUp.patientName, magicUrl)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-medium text-white transition-colors hover:bg-emerald-700"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>

              <a
                href={buildSmsUrl(followUp.patientPhone, followUp.patientName, magicUrl)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted"
              >
                <Smartphone className="h-3.5 w-3.5" />
                SMS
              </a>

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleRegenerate}
                loading={regenerating}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Regenerate
              </Button>

              <a
                href={magicUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-sky-700 transition-colors hover:bg-sky-50 dark:text-sky-300 dark:hover:bg-sky-950/60"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open Portal
              </a>
            </div>
          </div>
        </div>
      </Card>

      {/* Main Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 columns: Comparison Viewer + Submissions Timeline */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Photo Comparison Viewer</CardTitle>
              <CardDescription>
                Compare baseline clinic photos with remote patient submissions side-by-side or via interactive split slider.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ComparisonViewer
                baselinePhotos={followUp.baselinePhotos || []}
                submissions={followUp.submissions || []}
              />
            </CardContent>
          </Card>

          {/* Submissions Timeline */}
          <Card>
            <CardHeader>
              <CardTitle>
                Patient Submissions ({sortedSubmissions.length})
              </CardTitle>
              <CardDescription>
                Timeline of uploaded photos, videos, pain levels, and patient notes.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {sortedSubmissions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-surface-muted/30 px-6 py-10 text-center">
                  <p className="text-sm font-medium text-foreground">No submissions received yet</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Share the magic link with {followUp.patientName} via WhatsApp or SMS to receive their first update.
                  </p>
                </div>
              ) : (
                sortedSubmissions.map((sub, idx) => {
                  const painMeta = getPainMeta(sub.painLevel);
                  const photos = (sub.media || []).filter((m) => m.kind === 'image');
                  const videos = (sub.media || []).filter((m) => m.kind === 'video');

                  return (
                    <div
                      key={sub._id || idx}
                      className="rounded-2xl border border-border bg-surface-muted/25 p-4 sm:p-5"
                    >
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-foreground">
                            Submission #{sortedSubmissions.length - idx}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatDate(sub.submittedAt, true)}
                          </p>
                        </div>

                        {sub.painLevel ? (
                          <div
                            className={cn(
                              'inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold',
                              painMeta.bgClass,
                              painMeta.colorClass,
                              painMeta.borderClass,
                            )}
                          >
                            <span className="text-base leading-none">{painMeta.emoji}</span>
                            <span>
                              Pain {sub.painLevel}/10 · {painMeta.label}
                            </span>
                          </div>
                        ) : null}
                      </div>

                      {/* Pain visual meter */}
                      {sub.painLevel ? (
                        <div className="mb-4">
                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                            <div
                              className={cn(
                                'h-full rounded-full transition-all',
                                sub.painLevel <= 2
                                  ? 'bg-emerald-500'
                                  : sub.painLevel <= 4
                                    ? 'bg-teal-500'
                                    : sub.painLevel <= 6
                                      ? 'bg-amber-500'
                                      : sub.painLevel <= 8
                                        ? 'bg-orange-500'
                                        : 'bg-rose-500',
                              )}
                              style={{ width: `${Math.min(100, sub.painLevel * 10)}%` }}
                            />
                          </div>
                        </div>
                      ) : null}

                      {/* Patient note */}
                      {sub.patientNote && (
                        <div className="mb-4 rounded-xl border border-border/80 bg-surface p-3 text-sm text-foreground">
                          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Patient Note
                          </p>
                          <p className="whitespace-pre-wrap leading-relaxed">{sub.patientNote}</p>
                        </div>
                      )}

                      {/* Photo gallery */}
                      {photos.length > 0 && (
                        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                          {photos.map((photo, pIdx) => {
                            const fullUrl = getMediaUrl(photo.url);
                            const label = getAngleLabel(photo.angle);
                            return (
                              <button
                                key={photo._id || pIdx}
                                type="button"
                                onClick={() => setLightbox({ url: fullUrl, label })}
                                className="group relative aspect-square overflow-hidden rounded-xl border border-border bg-slate-950/5 text-left transition-all hover:border-sky-400"
                              >
                                <img
                                  src={fullUrl}
                                  alt={label}
                                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                />
                                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-transparent p-2">
                                  <p className="truncate text-[11px] font-medium text-white">
                                    {label}
                                  </p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Video player */}
                      {videos.length > 0 && (
                        <div className="space-y-2">
                          {videos.map((vid, vIdx) => (
                            <div
                              key={vid._id || vIdx}
                              className="overflow-hidden rounded-xl border border-border bg-slate-950"
                            >
                              <video
                                src={getMediaUrl(vid.url)}
                                controls
                                preload="metadata"
                                className="max-h-72 w-full"
                              />
                              <div className="flex items-center justify-between bg-surface px-3 py-1.5 text-[11px] text-muted-foreground">
                                <span className="inline-flex items-center gap-1 font-medium text-foreground">
                                  <Video className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                                  Patient Video Clip
                                </span>
                                {vid.size ? <span>{formatBytes(vid.size)}</span> : null}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right column: Dentist Action Panel & Feedback History */}
        <div className="space-y-6">
          <Card className="sticky top-24">
            <CardHeader>
              <CardTitle>Dentist Action Panel</CardTitle>
              <CardDescription>
                Review this follow-up, add clinical notes, request a retake, or mark complete.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">
                  Feedback / Message to Patient
                </label>
                <Textarea
                  value={feedbackMessage}
                  onChange={(e) => setFeedbackMessage(e.target.value)}
                  rows={4}
                  placeholder="Write clinical observations or clear retake guidance (e.g. 'Please retake the lower arch photo in brighter lighting')."
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                  Patient Portal Instructions <span className="font-normal">(updated on retake)</span>
                </label>
                <Textarea
                  value={updatedInstructions}
                  onChange={(e) => setUpdatedInstructions(e.target.value)}
                  rows={3}
                  placeholder="Instructions shown at the top of the patient portal..."
                />
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <Button
                  type="button"
                  variant="teal"
                  loading={actionLoading === 'completed'}
                  onClick={() => handleAction('completed')}
                  className="w-full"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Mark Completed
                </Button>

                <Button
                  type="button"
                  variant="amber"
                  loading={actionLoading === 'needs_retake'}
                  onClick={() => handleAction('needs_retake')}
                  className="w-full"
                >
                  <RotateCcw className="h-4 w-4" />
                  Request Retake
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  loading={actionLoading === 'comment'}
                  onClick={() => handleAction('comment')}
                  className="w-full"
                >
                  <Send className="h-4 w-4" />
                  Add Comment
                </Button>
              </div>

              {/* Feedback history */}
              <div className="border-t border-border pt-4">
                <h4 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <MessageSquare className="h-3.5 w-3.5" />
                  Feedback Log ({sortedFeedback.length})
                </h4>

                {sortedFeedback.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No dentist feedback recorded yet.</p>
                ) : (
                  <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                    {sortedFeedback.map((fb, idx) => (
                      <div
                        key={fb._id || idx}
                        className={cn(
                          'rounded-xl border p-3 text-xs',
                          fb.action === 'needs_retake'
                            ? 'border-amber-200 bg-amber-50/70 dark:border-amber-800/60 dark:bg-amber-950/40'
                            : fb.action === 'completed'
                              ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-800/60 dark:bg-emerald-950/40'
                              : 'border-border bg-surface-muted/40',
                        )}
                      >
                        <div className="mb-1 flex items-center justify-between gap-2">
                          <span className="font-semibold capitalize text-foreground">
                            {fb.action.replace('_', ' ')}
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            {formatDate(fb.createdAt)}
                          </span>
                        </div>
                        <p className="leading-relaxed text-foreground/90">{fb.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Lightbox Modal */}
      <AnimatePresence>
        {lightbox && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
            onClick={() => setLightbox(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5 text-white">
                <span className="text-sm font-medium">{lightbox.label}</span>
                <button
                  type="button"
                  onClick={() => setLightbox(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                  aria-label="Close lightbox"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <img
                src={lightbox.url}
                alt={lightbox.label}
                className="max-h-[80vh] w-full object-contain"
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
