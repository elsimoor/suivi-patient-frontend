'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  Plus,
  RefreshCw,
  Repeat,
  RotateCcw,
  Send,
  Smartphone,
  Sparkles,
  Square,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/StatusBadge';
import { ComparisonViewer } from '@/components/ComparisonViewer';
import { DentalPhotoLightbox } from '@/components/DentalPhotoLightbox';
import { FollowUpTimelineBar } from '@/components/FollowUpTimelineBar';
import { FollowUpDentalChart } from '@/components/FollowUpDentalChart';
import { PainTrendChart } from '@/components/PainTrendChart';
import { VoiceMessageButton } from '@/components/VoiceMessageButton';
import {
  deleteFollowUp,
  getFollowUp,
  getFollowUpTimeline,
  getMediaUrl,
  regenerateFollowUpLink,
  requestNextRound,
  sendDentistMessage,
  sendDentistVoiceMessage,
  updateFollowUpChecklist,
  updateFollowUpCredentials,
  updateFollowUpStatus,
} from '@/lib/api';
import {
  ALL_DENTAL_ANGLES,
  ANGLE_META,
  getAngleLabel,
  type ChecklistItem,
  type DentalAngle,
  type DentalChartMap,
  type FeedbackAction,
  type FollowUp,
  type FollowUpMessage,
  type NextRoundResponse,
} from '@/lib/types';
import {
  buildMagicPortalUrl,
  buildSmsUrl,
  buildWhatsAppUrl,
  cn,
  formatBytes,
  formatDate,
  formatRelativeTime,
  getPainMeta,
} from '@/lib/utils';
import {
  WHATSAPP_LANGUAGES,
  WHATSAPP_TEMPLATES,
  buildWhatsAppTemplateMessage,
  buildWhatsAppTemplateUrl,
  type WhatsAppLanguage,
  type WhatsAppTemplateKey,
} from '@/lib/whatsappTemplates';

export default function FollowUpDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id;

  const [followUp, setFollowUp] = useState<FollowUp | null>(null);
  const [previousChart, setPreviousChart] = useState<DentalChartMap | undefined>(undefined);
  const [previousRoundLabel, setPreviousRoundLabel] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Dentist Action Panel
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [updatedInstructions, setUpdatedInstructions] = useState('');
  const [actionLoading, setActionLoading] = useState<FeedbackAction | null>(null);

  // Patient Login Credentials Manager
  const [credUsername, setCredUsername] = useState('');
  const [credLoading, setCredLoading] = useState(false);
  const [tempPasswordInfo, setTempPasswordInfo] = useState<{
    username: string;
    temporaryPassword?: string;
    loginUrl: string;
    whatsappUrl: string;
    smsUrl: string;
  } | null>(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  // Care Checklist
  const [newTaskLabel, setNewTaskLabel] = useState('');
  const [checklistBusy, setChecklistBusy] = useState(false);

  // Messaging Thread
  const [chatText, setChatText] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  // Lightbox state
  const [lightbox, setLightbox] = useState<{ url: string; label: string } | null>(null);

  // WhatsApp Templates popover state
  const [waMenuOpen, setWaMenuOpen] = useState(false);
  const [waLang, setWaLang] = useState<WhatsAppLanguage>('fr');
  const waMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!waMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (waMenuRef.current && !waMenuRef.current.contains(e.target as Node)) {
        setWaMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setWaMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [waMenuOpen]);

  // Request Another Check-In (Next Round) mini modal state
  const [nextRoundOpen, setNextRoundOpen] = useState(false);
  const [nextRoundInstructions, setNextRoundInstructions] = useState('');
  const [nextRoundDueInDays, setNextRoundDueInDays] = useState<number>(7);
  const [nextRoundAngles, setNextRoundAngles] = useState<DentalAngle[]>(['frontal']);
  const [nextRoundRequireVideo, setNextRoundRequireVideo] = useState(false);
  const [nextRoundSubmitting, setNextRoundSubmitting] = useState(false);
  const [nextRoundResult, setNextRoundResult] = useState<NextRoundResponse | null>(null);
  const [nextRoundCopied, setNextRoundCopied] = useState(false);

  const loadFollowUp = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      setPreviousChart(undefined);
      setPreviousRoundLabel(undefined);
      const [data, timeline] = await Promise.all([
        getFollowUp(id),
        getFollowUpTimeline(id).catch(() => null),
      ]);
      setFollowUp(data);
      setUpdatedInstructions(data.instructions || '');
      setCredUsername(data.patientAuth?.username || data.patientEmail || data.patientPhone || '');

      if (timeline && Array.isArray(timeline.nodes) && timeline.nodes.length > 1) {
        const currentIndex = timeline.nodes.findIndex((n) => n._id === id);
        if (currentIndex > 0) {
          const prevNode = timeline.nodes[currentIndex - 1];
          try {
            const prevRound = await getFollowUp(prevNode._id);
            setPreviousChart(prevRound.dentalChart || {});
            setPreviousRoundLabel(`Round ${prevNode.roundNumber}`);
          } catch {
            // Previous round unavailable; omit longitudinal diff cleanly
          }
        }
      }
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

  const handleToggleRequireLogin = async () => {
    if (!followUp) return;
    const nextRequire = !followUp.patientAuth?.requireLogin;
    try {
      setCredLoading(true);
      const res = await updateFollowUpCredentials(followUp._id, {
        username: credUsername.trim() || undefined,
        requireLogin: nextRequire,
      });
      setFollowUp((prev) =>
        prev
          ? {
              ...prev,
              patientAuth: {
                ...prev.patientAuth,
                username: res.username,
                requireLogin: res.requireLogin,
                hasPassword: prev.patientAuth?.hasPassword || Boolean(res.temporaryPassword),
              },
            }
          : prev,
      );
      setCredUsername(res.username);
      if (res.temporaryPassword) {
        setTempPasswordInfo(res);
      }
      toast.success(nextRequire ? 'Patient login required enabled' : 'Patient login gate disabled');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update login requirement');
    } finally {
      setCredLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!followUp) return;
    try {
      setCredLoading(true);
      const res = await updateFollowUpCredentials(followUp._id, {
        username: credUsername.trim() || undefined,
        generateNewPassword: true,
      });
      setFollowUp((prev) =>
        prev
          ? {
              ...prev,
              patientAuth: {
                ...prev.patientAuth,
                username: res.username,
                requireLogin: res.requireLogin,
                hasPassword: true,
                passwordUpdatedAt: new Date().toISOString(),
              },
            }
          : prev,
      );
      setCredUsername(res.username);
      setTempPasswordInfo(res);
      toast.success('New temporary password generated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not generate new password');
    } finally {
      setCredLoading(false);
    }
  };

  const handleCopyCredentials = async () => {
    if (!followUp) return;
    const loginUrl =
      tempPasswordInfo?.loginUrl ||
      (typeof window !== 'undefined' ? `${window.location.origin}/portal/login` : '/portal/login');
    const uname = tempPasswordInfo?.username || followUp.patientAuth?.username || credUsername;
    const pwdLine = tempPasswordInfo?.temporaryPassword
      ? `\nPassword: ${tempPasswordInfo.temporaryPassword}`
      : '';
    const text = `Dental Follow-Up Portal\nLogin URL: ${loginUrl}\nUsername: ${uname}${pwdLine}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCreds(true);
      toast.success('Credentials copied');
      setTimeout(() => setCopiedCreds(false), 2000);
    } catch {
      toast.error('Failed to copy credentials');
    }
  };

  const handleAddChecklistTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUp || !newTaskLabel.trim()) return;
    try {
      setChecklistBusy(true);
      const res = await updateFollowUpChecklist(followUp._id, {
        action: 'add',
        label: newTaskLabel.trim(),
      });
      setFollowUp((prev) => (prev ? { ...prev, careChecklist: res.careChecklist } : prev));
      setNewTaskLabel('');
      toast.success('Care task added');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not add task');
    } finally {
      setChecklistBusy(false);
    }
  };

  const handleToggleChecklistTask = async (item: ChecklistItem) => {
    if (!followUp) return;
    const itemId = item._id || item.id;
    if (!itemId) return;
    try {
      const res = await updateFollowUpChecklist(followUp._id, {
        action: 'toggle',
        itemId,
        completed: !item.completed,
      });
      setFollowUp((prev) => (prev ? { ...prev, careChecklist: res.careChecklist } : prev));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update task');
    }
  };

  const handleRemoveChecklistTask = async (item: ChecklistItem) => {
    if (!followUp) return;
    const itemId = item._id || item.id;
    if (!itemId) return;
    try {
      const res = await updateFollowUpChecklist(followUp._id, {
        action: 'remove',
        itemId,
      });
      setFollowUp((prev) => (prev ? { ...prev, careChecklist: res.careChecklist } : prev));
      toast.success('Task removed');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not remove task');
    }
  };

  const handleSendDentistMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUp || !chatText.trim()) return;
    try {
      setSendingMsg(true);
      const res = await sendDentistMessage(followUp._id, chatText.trim());
      setFollowUp((prev) => (prev ? { ...prev, messages: res.messages } : prev));
      setChatText('');
      toast.success('Message sent to patient');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send message');
    } finally {
      setSendingMsg(false);
    }
  };

  const handleSendDentistVoiceMessage = async (audioBlob: Blob, durationSec: number) => {
    if (!followUp) return;
    const res = await sendDentistVoiceMessage(followUp._id, audioBlob, durationSec);
    setFollowUp((prev) => (prev ? { ...prev, messages: res.messages } : prev));
    toast.success('Voice message sent to patient');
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

  const handleOpenNextRound = () => {
    if (!followUp) return;
    setNextRoundInstructions(followUp.instructions || '');
    setNextRoundDueInDays(followUp.recurrenceIntervalDays || 7);
    setNextRoundAngles(
      followUp.requestedAngles && followUp.requestedAngles.length > 0
        ? [...followUp.requestedAngles]
        : ['frontal'],
    );
    setNextRoundRequireVideo(Boolean(followUp.requireVideo));
    setNextRoundResult(null);
    setNextRoundCopied(false);
    setNextRoundOpen(true);
  };

  const handleToggleNextRoundAngle = (angle: DentalAngle) => {
    setNextRoundAngles((prev) =>
      prev.includes(angle) ? prev.filter((a) => a !== angle) : [...prev, angle],
    );
  };

  const handleSubmitNextRound = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUp) return;
    if (nextRoundAngles.length === 0) {
      toast.error('Select at least one photo angle');
      return;
    }
    try {
      setNextRoundSubmitting(true);
      const res = await requestNextRound(followUp._id, {
        instructions: nextRoundInstructions.trim() || undefined,
        dueInDays: nextRoundDueInDays,
        requestedAngles: nextRoundAngles,
        requireVideo: nextRoundRequireVideo,
      });
      setNextRoundResult(res);
      toast.success('Next check-in round created!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create next check-in');
    } finally {
      setNextRoundSubmitting(false);
    }
  };

  const handleCopyNextRoundLink = async () => {
    if (!nextRoundResult) return;
    const url = buildMagicPortalUrl(
      nextRoundResult.followUp?.magicToken,
      nextRoundResult.magicLink,
    );
    try {
      await navigator.clipboard.writeText(url);
      setNextRoundCopied(true);
      toast.success('New magic link copied');
      setTimeout(() => setNextRoundCopied(false), 2000);
    } catch {
      toast.error('Could not copy link');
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
      router.push('/dashboard');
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
          href="/dashboard"
          className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-teal-700 px-4 text-sm font-medium text-white hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          Back to Follow-Ups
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

  const checklist: ChecklistItem[] = followUp.careChecklist || [];
  const completedTasks = checklist.filter((c) => c.completed).length;
  const messages: FollowUpMessage[] = followUp.messages || [];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Top breadcrumb */}
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/dashboard"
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

      {/* Interactive Request Version / Timeline Node Bar */}
      <FollowUpTimelineBar
        followUpId={followUp._id}
        onRequestNext={handleOpenNextRound}
      />

      {/* Patient Header & Magic Link Bar */}
      <Card className="relative z-20 overflow-visible">
        <div className="p-5 sm:p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                  {followUp.patientName}
                </h1>
                <StatusBadge status={followUp.status} />
                {(followUp.recurrenceIntervalDays ||
                  (followUp.totalRounds && followUp.totalRounds > 1) ||
                  (followUp.roundNumber && followUp.roundNumber > 1)) && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-foreground">
                    <Repeat className="h-3 w-3" strokeWidth={1.75} />
                    Round {followUp.roundNumber || 1}
                    {followUp.totalRounds ? ` of ${followUp.totalRounds}` : ''}
                    {followUp.recurrenceIntervalDays
                      ? ` · Every ${followUp.recurrenceIntervalDays} days`
                      : ''}
                  </span>
                )}
                {followUp.patientAuth?.requireLogin && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-medium text-teal-700 dark:border-teal-800/70 dark:bg-teal-950/50 dark:text-teal-300">
                    <Lock className="h-3 w-3" />
                    Login Required
                  </span>
                )}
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
                    className="rounded-full border border-border bg-surface-muted/70 px-2.5 py-0.5 text-[11px] font-medium text-foreground"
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

            <div className="shrink-0">
              <Button
                type="button"
                variant="teal"
                onClick={handleOpenNextRound}
                className="w-full shadow-sm sm:w-auto"
              >
                <CalendarPlus className="h-4 w-4" />
                Request Another Check-In
              </Button>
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
              {followUp.portalOpenedAt ? (
                <span
                  title={`Portal opened ${formatDate(followUp.portalOpenedAt, true)}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-medium tabular-nums text-teal-700 dark:border-teal-800/70 dark:bg-teal-950/50 dark:text-teal-300"
                >
                  <Eye className="h-3 w-3" strokeWidth={1.75} />
                  Opened {formatRelativeTime(followUp.portalOpenedAt)}
                </span>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-surface px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                  <EyeOff className="h-3 w-3" strokeWidth={1.75} />
                  Not opened yet
                </span>
              )}
              <Input readOnly value={magicUrl} className="h-9 font-mono text-xs" />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" size="sm" variant="teal" onClick={handleCopy}>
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

              <div ref={waMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setWaMenuOpen((prev) => !prev)}
                  aria-expanded={waMenuOpen}
                  aria-haspopup="menu"
                  className={cn(
                    'inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors',
                    waMenuOpen
                      ? 'border-teal-600 bg-teal-50 text-teal-800 dark:border-teal-500 dark:bg-teal-950/50 dark:text-teal-300'
                      : 'border-border bg-surface text-foreground hover:bg-surface-muted',
                  )}
                >
                  <MessageSquare className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
                  Templates
                  <ChevronDown
                    className={cn('h-3.5 w-3.5 transition-transform', waMenuOpen && 'rotate-180')}
                    strokeWidth={1.75}
                  />
                </button>

                {waMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-surface p-3 shadow-lg"
                  >
                    <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-border pb-2">
                      <span className="text-xs font-semibold text-foreground">
                        WhatsApp Templates
                      </span>
                      <div className="inline-flex items-center rounded-lg border border-border bg-surface-muted/60 p-0.5">
                        {WHATSAPP_LANGUAGES.map((lang) => (
                          <button
                            key={lang.code}
                            type="button"
                            onClick={() => setWaLang(lang.code)}
                            className={cn(
                              'rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors',
                              waLang === lang.code
                                ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950'
                                : 'text-muted-foreground hover:text-foreground',
                            )}
                          >
                            {lang.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      {WHATSAPP_TEMPLATES.map((tpl) => {
                        const ctx = {
                          patientName: followUp.patientName,
                          portalUrl: magicUrl,
                          dueDate: followUp.dueDate,
                        };
                        const waUrl = buildWhatsAppTemplateUrl(
                          followUp.patientPhone,
                          tpl.key as WhatsAppTemplateKey,
                          waLang,
                          ctx,
                        );
                        const handleCopyTemplate = async () => {
                          try {
                            const text = buildWhatsAppTemplateMessage(
                              tpl.key as WhatsAppTemplateKey,
                              waLang,
                              ctx,
                            );
                            await navigator.clipboard.writeText(text);
                            toast.success(`${tpl.shortLabel} template (${waLang.toUpperCase()}) copied`);
                          } catch {
                            toast.error('Could not copy template');
                          }
                        };

                        return (
                          <div
                            key={tpl.key}
                            className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-background px-2.5 py-2 transition-colors hover:border-slate-300 dark:hover:border-slate-600"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-xs font-medium text-foreground">
                                {tpl.label}
                              </p>
                              <p className="truncate text-[11px] text-muted-foreground">
                                {tpl.description}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={handleCopyTemplate}
                                title={`Copy ${tpl.label} (${waLang.toUpperCase()})`}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-surface text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground"
                              >
                                <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                              </button>
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noreferrer"
                                onClick={() => setWaMenuOpen(false)}
                                title={`Send ${tpl.label} via WhatsApp (${waLang.toUpperCase()})`}
                                className="inline-flex h-7 items-center gap-1 rounded-md bg-emerald-600 px-2 text-[11px] font-medium text-white transition-colors hover:bg-emerald-700"
                              >
                                <MessageCircle className="h-3 w-3" strokeWidth={1.75} />
                                Send
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* SMS button hidden for now
              <a
                href={buildSmsUrl(followUp.patientPhone, followUp.patientName, magicUrl)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted"
              >
                <Smartphone className="h-3.5 w-3.5" />
                SMS
              </a>
              */}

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

      {/* Round-by-Round FDI Dental Chart with Longitudinal Diff */}
      <FollowUpDentalChart
        followUpId={followUp._id}
        roundNumber={followUp.roundNumber}
        initialChart={followUp.dentalChart}
        previousChart={previousChart}
        previousLabel={previousRoundLabel}
        onSaved={(savedChart) =>
          setFollowUp((prev) => (prev ? { ...prev, dentalChart: savedChart } : prev))
        }
      />

      {/* Main Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 columns: Comparison Viewer, Pain Trend Chart, Submissions Timeline */}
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

          {/* Pain Trend Chart */}
          {sortedSubmissions.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Pain Level Trend</CardTitle>
                <CardDescription>
                  Patient-reported discomfort (1–10) tracked over time across submissions.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <PainTrendChart submissions={followUp.submissions || []} />
              </CardContent>
            </Card>
          )}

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

          {/* Dentist <-> Patient Messaging Thread Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                Patient Messaging Thread ({messages.length})
              </CardTitle>
              <CardDescription>
                Reassure your patient, answer recovery questions, and keep clinical guidance in one place.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="max-h-80 space-y-2.5 overflow-y-auto rounded-2xl border border-border bg-surface-muted/25 p-3.5">
                {messages.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    No messages yet. Send a reassuring note to start the conversation.
                  </p>
                ) : (
                  messages.map((msg, idx) => {
                    const isDentist = msg.sender === 'dentist';
                    return (
                      <div
                        key={msg._id || idx}
                        className={cn('flex flex-col', isDentist ? 'items-end' : 'items-start')}
                      >
                          <div
                            className={cn(
                              'max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm',
                              isDentist
                                ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950'
                                : 'border border-border bg-surface text-foreground',
                            )}
                          >
                            {msg.audioUrl && (
                              <audio
                                controls
                                src={getMediaUrl(msg.audioUrl)}
                                preload="metadata"
                                className="h-9 w-56 max-w-full sm:w-64"
                              />
                            )}
                            {msg.text ? (
                              <p
                                className={cn(
                                  'whitespace-pre-wrap leading-relaxed',
                                  msg.audioUrl && 'mt-1.5 text-xs opacity-90',
                                )}
                              >
                                {msg.text}
                              </p>
                            ) : null}
                          </div>
                        <span className="mt-1 px-1 text-[10px] tabular-nums text-muted-foreground">
                          {isDentist ? 'You' : followUp.patientName.split(' ')[0]} ·{' '}
                          {formatDate(msg.createdAt, true)}
                          {msg.audioUrl && msg.durationSec
                            ? ` · ${Math.floor(msg.durationSec / 60)}:${String(Math.floor(msg.durationSec % 60)).padStart(2, '0')}`
                            : ''}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleSendDentistMessage} className="flex items-center gap-2">
                <Input
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Write a reassuring clinical reply..."
                  className="flex-1"
                />
                <VoiceMessageButton
                  onSend={handleSendDentistVoiceMessage}
                  disabled={sendingMsg}
                />
                <Button type="submit" variant="teal" loading={sendingMsg}>
                  <Send className="h-4 w-4" />
                  Send
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right column: Credentials, Care Checklist, Dentist Action Panel */}
        <div className="space-y-6">
          {/* Patient Login Credentials Manager Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <KeyRound className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                Patient Login Credentials
              </CardTitle>
              <CardDescription>
                Manage optional password protection for the patient portal.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Username
                </label>
                <Input
                  value={credUsername}
                  onChange={(e) => setCredUsername(e.target.value)}
                  placeholder="e.g. patient.name or phone"
                  className="h-9 font-mono text-xs"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border bg-surface-muted/40 px-3 py-2.5">
                <div className="pr-2">
                  <p className="text-xs font-semibold text-foreground">Require Login</p>
                  <p className="text-[11px] text-muted-foreground">
                    Gate magic link with password
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(followUp.patientAuth?.requireLogin)}
                  disabled={credLoading}
                  onClick={handleToggleRequireLogin}
                  className={cn(
                    'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:opacity-50',
                    followUp.patientAuth?.requireLogin
                      ? 'bg-teal-600 dark:bg-teal-500'
                      : 'bg-slate-300 dark:bg-slate-700',
                  )}
                >
                  <span
                    className={cn(
                      'inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform',
                      followUp.patientAuth?.requireLogin ? 'translate-x-6' : 'translate-x-1',
                    )}
                  />
                </button>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={credLoading}
                onClick={handleResetPassword}
                className="w-full"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Reset / Generate New Password
              </Button>

              {tempPasswordInfo?.temporaryPassword && (
                <div className="space-y-2 rounded-xl border border-teal-200 bg-teal-50/70 p-3 text-xs dark:border-teal-800/70 dark:bg-teal-950/40">
                  <p className="font-semibold text-teal-900 dark:text-teal-200">
                    Temporary Password Ready
                  </p>
                  <div className="space-y-1 font-mono text-[11px]">
                    <p>
                      <span className="text-muted-foreground">User:</span>{' '}
                      <strong className="text-foreground">{tempPasswordInfo.username}</strong>
                    </p>
                    <p>
                      <span className="text-muted-foreground">Pass:</span>{' '}
                      <strong className="text-foreground">{tempPasswordInfo.temporaryPassword}</strong>
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={copiedCreds ? 'teal' : 'secondary'}
                  onClick={handleCopyCredentials}
                  className="flex-1"
                >
                  {copiedCreds ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedCreds ? 'Copied' : 'Copy Creds'}
                </Button>

                {tempPasswordInfo?.whatsappUrl && (
                  <a
                    href={tempPasswordInfo.whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-medium text-white hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
                  </a>
                )}
              </div>

              {followUp.patientAuth?.passwordUpdatedAt && (
                <p className="text-[10px] text-muted-foreground">
                  Password updated {formatDate(followUp.patientAuth.passwordUpdatedAt, true)}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Recovery Care Checklist Card */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <CheckSquare className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                  Care Checklist
                </CardTitle>
                <span className="text-xs font-semibold text-teal-700 dark:text-teal-300">
                  {completedTasks}/{checklist.length}
                </span>
              </div>
              <CardDescription>
                Assign daily recovery tasks synced live with the patient portal.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {checklist.length > 0 && (
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                  <div
                    className="h-full rounded-full bg-teal-500 transition-all"
                    style={{
                      width: `${Math.round((completedTasks / checklist.length) * 100)}%`,
                    }}
                  />
                </div>
              )}

              {checklist.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No recovery tasks added yet.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {checklist.map((item, idx) => {
                    const key = item._id || item.id || String(idx);
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-muted/30 px-2.5 py-2"
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleChecklistTask(item)}
                          className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs"
                        >
                          {item.completed ? (
                            <CheckSquare className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
                          ) : (
                            <Square className="h-4 w-4 shrink-0 text-muted-foreground" />
                          )}
                          <span
                            className={cn(
                              'truncate',
                              item.completed
                                ? 'text-muted-foreground line-through'
                                : 'text-foreground',
                            )}
                          >
                            {item.label}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveChecklistTask(item)}
                          aria-label={`Remove ${item.label}`}
                          className="rounded-md p-1 text-muted-foreground hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <form onSubmit={handleAddChecklistTask} className="flex gap-2 pt-1">
                <Input
                  value={newTaskLabel}
                  onChange={(e) => setNewTaskLabel(e.target.value)}
                  placeholder="Add recovery task..."
                  className="h-9 text-xs"
                />
                <Button type="submit" size="sm" variant="teal" loading={checklistBusy}>
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Dentist Action Panel */}
          <Card>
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

      {/* Request Another Check-In (Next Round) Mini Modal */}
      <Modal
        open={nextRoundOpen}
        onClose={() => setNextRoundOpen(false)}
        size="md"
        title={
          nextRoundResult
            ? 'Next Check-In Ready!'
            : 'Request Another Check-In'
        }
        description={
          nextRoundResult
            ? `Share the fresh link with ${followUp.patientName} or jump to the new round.`
            : `Create Round ${(followUp.roundNumber || 1) + 1} for ${followUp.patientName} with pre-filled settings.`
        }
      >
        {nextRoundResult ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4 dark:border-teal-800/60 dark:bg-teal-950/40">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-teal-900 dark:text-teal-200">
                    {nextRoundResult.followUp?.patientName || followUp.patientName} · Round{' '}
                    {nextRoundResult.followUp?.roundNumber || (followUp.roundNumber || 1) + 1}
                  </p>
                  <p className="mt-0.5 text-xs text-teal-700 dark:text-teal-300/90">
                    Due in {nextRoundDueInDays} day{nextRoundDueInDays === 1 ? '' : 's'}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                New Magic Link
              </label>
              <div className="flex items-center gap-2">
                <Input
                  readOnly
                  value={buildMagicPortalUrl(
                    nextRoundResult.followUp?.magicToken,
                    nextRoundResult.magicLink,
                  )}
                  className="font-mono text-xs"
                />
                <Button
                  type="button"
                  variant={nextRoundCopied ? 'teal' : 'primary'}
                  onClick={handleCopyNextRoundLink}
                >
                  {nextRoundCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {nextRoundCopied ? 'Copied' : 'Copy'}
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <a
                href={nextRoundResult.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                Send via WhatsApp
              </a>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const newId = nextRoundResult.followUp?._id;
                  setNextRoundOpen(false);
                  if (newId) router.push(`/follow-ups/${newId}`);
                }}
              >
                <ExternalLink className="h-4 w-4" />
                Open New Round
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmitNextRound} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-foreground">
                Due in (days)
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                {[3, 7, 14, 30].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setNextRoundDueInDays(d)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                      nextRoundDueInDays === d
                        ? 'border-sky-500 bg-sky-50 text-sky-800 dark:border-sky-400 dark:bg-sky-950/60 dark:text-sky-200'
                        : 'border-border bg-surface text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {d} days
                  </button>
                ))}
                <Input
                  type="number"
                  min={1}
                  max={180}
                  value={nextRoundDueInDays}
                  onChange={(e) => setNextRoundDueInDays(Math.max(1, Number(e.target.value) || 1))}
                  className="h-8 w-20 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-foreground">
                Requested Photo Angles
              </label>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {ALL_DENTAL_ANGLES.map((angle) => {
                  const selected = nextRoundAngles.includes(angle);
                  return (
                    <button
                      key={angle}
                      type="button"
                      onClick={() => handleToggleNextRoundAngle(angle)}
                      className={cn(
                        'flex items-center justify-between rounded-xl border px-2.5 py-2 text-left text-[11px] font-medium transition-colors',
                        selected
                          ? 'border-sky-500 bg-sky-50 text-sky-800 dark:border-sky-400 dark:bg-sky-950/60 dark:text-sky-200'
                          : 'border-border bg-surface text-muted-foreground hover:text-foreground',
                      )}
                    >
                      <span>{ANGLE_META[angle].shortLabel}</span>
                      {selected && <Check className="h-3 w-3 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-foreground">
                Instructions for Patient
              </label>
              <Textarea
                value={nextRoundInstructions}
                onChange={(e) => setNextRoundInstructions(e.target.value)}
                rows={3}
                placeholder="Instructions for this next check-in..."
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs text-foreground hover:bg-surface-muted">
              <input
                type="checkbox"
                checked={nextRoundRequireVideo}
                onChange={(e) => setNextRoundRequireVideo(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
              />
              Request short video clip
            </label>

            <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
              <Button type="button" variant="ghost" onClick={() => setNextRoundOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="teal" loading={nextRoundSubmitting}>
                <CalendarPlus className="h-4 w-4" />
                Create Next Check-In
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Clinical Photo Inspector Lightbox */}
      <DentalPhotoLightbox
        open={Boolean(lightbox)}
        url={lightbox?.url || ''}
        label={lightbox?.label || ''}
        onClose={() => setLightbox(null)}
        onRequestRetake={() => {
          const photoLabel = lightbox?.label || 'this photo';
          setFeedbackMessage((prev) =>
            prev.trim()
              ? prev
              : `Please retake the "${photoLabel}" photo in brighter lighting with your mouth centered.`
          );
          void handleAction('needs_retake');
        }}
      />
    </div>
  );
}
