'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  CheckSquare,
  Eye,
  EyeOff,
  HeartPulse,
  History,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  MessageSquare,
  PhoneCall,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  User,
  Video,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { AngleSilhouette } from '@/components/AngleSilhouette';
import { PainTrendChart } from '@/components/PainTrendChart';
import { PatientCameraModal } from '@/components/PatientCameraModal';
import { PatientShell } from '@/components/PatientShell';
import { clearPortalDraft, loadPortalDraft, savePortalDraft } from '@/lib/portalDraft';
import {
  clearPatientSession,
  getMediaUrl,
  getPatientSessionToken,
  getPatientSessionUsername,
  getPortalFollowUp,
  patientLogin,
  sendPatientMessage,
  submitPortalFollowUp,
  togglePatientChecklistItem,
} from '@/lib/api';
import {
  ANGLE_META,
  getAngleLabel,
  type ChecklistItem,
  type DentalAngle,
  type FollowUpMessage,
  type FollowUpStatus,
  type PortalFollowUp,
} from '@/lib/types';
import { cn, formatDate, getPainMeta } from '@/lib/utils';

interface SelectedAngleFile {
  file: File;
  previewUrl: string;
}

type PortalTab = 'submit' | 'checklist' | 'messages' | 'history';

const SYMPTOM_CHIPS = [
  'No discomfort',
  'Mild swelling',
  'Sensitivity to cold',
  'Tight sutures',
  'Bleeding',
  'Jaw stiffness',
];

const QUICK_QUESTION_CHIPS = [
  'Is mild swelling normal?',
  'When can I brush normally?',
  'Can I eat solid food?',
  'I need to reschedule',
];

const JOURNEY_STEPS = [
  { key: 'requested', label: 'Requested' },
  { key: 'sent', label: 'Sent' },
  { key: 'review', label: 'Review' },
  { key: 'done', label: 'Done' },
] as const;

function getJourneyStepIndex(status: FollowUpStatus, hasJustSubmitted: boolean): number {
  if (status === 'completed') return 4; // All 4 steps complete
  if (hasJustSubmitted || status === 'photos_received') return 2; // 1 & 2 done, 3 active
  if (status === 'needs_retake') return 1; // 1 done, 2 active (retake needed)
  return 0; // Step 1 active
}

export default function PatientPortalPage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const token = params?.token;

  const [portal, setPortal] = useState<PortalFollowUp | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Auth gate state
  const [authGate, setAuthGate] = useState<{
    usernameHint?: string;
    patientName: string;
    status: FollowUpStatus;
  } | null>(null);
  const [gateUsername, setGateUsername] = useState('');
  const [gatePassword, setGatePassword] = useState('');
  const [gateShowPass, setGateShowPass] = useState(false);
  const [gateSubmitting, setGateSubmitting] = useState(false);
  const [gateError, setGateError] = useState<string | null>(null);
  const [hasSession, setHasSession] = useState(false);

  // Tabs
  const [activeTab, setActiveTab] = useState<PortalTab>('submit');

  // Submit form state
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

  // Messages state
  const [chatText, setChatText] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  // Guided live camera modal state
  const [cameraAngle, setCameraAngle] = useState<DentalAngle | null>(null);

  // Checklist busy state
  const [togglingItemId, setTogglingItemId] = useState<string | null>(null);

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
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const chatInputRef = useRef<HTMLInputElement | null>(null);

  const loadPortal = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      setHasSession(Boolean(getPatientSessionToken()));
      const data = await getPortalFollowUp(token);
      if (data.requiresAuth) {
        const qs = new URLSearchParams({ next: `/portal/${token}` });
        if (data.usernameHint) qs.set('username', data.usernameHint);
        router.replace(`/portal/login?${qs.toString()}`);
        return;
      } else {
        setAuthGate(null);
        setPortal(data.followUp);
      }
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'This follow-up link is invalid or has expired.',
      );
    } finally {
      setLoading(false);
    }
  }, [token, router]);

  useEffect(() => {
    loadPortal();
  }, [loadPortal]);

  // Auto-scroll messages to newest when opening Messages tab or receiving new messages
  const messageCount = portal?.messages?.length ?? 0;
  useEffect(() => {
    if (activeTab === 'messages') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [activeTab, messageCount]);

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      if (progressTimerRef.current) window.clearInterval(progressTimerRef.current);
      Object.values(angleFiles).forEach((entry) => URL.revokeObjectURL(entry.previewUrl));
      if (videoFile) URL.revokeObjectURL(videoFile.previewUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGateLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setGateError(null);
    if (!gateUsername.trim() || !gatePassword) {
      setGateError('Please enter your username and password.');
      return;
    }
    try {
      setGateSubmitting(true);
      await patientLogin(gateUsername.trim(), gatePassword);
      setGatePassword('');
      toast.success('Unlocked successfully');
      await loadPortal();
    } catch (err) {
      setGateError(
        err instanceof Error ? err.message : 'Invalid credentials. Please try again.',
      );
    } finally {
      setGateSubmitting(false);
    }
  };

  const handleSignOut = () => {
    clearPatientSession();
    setHasSession(false);
    toast.success('Signed out');
    loadPortal();
  };

  const handleSelectAngleFile = (angle: string, fileList: FileList | null) => {
    const file = fileList?.[0];
    if (!file) return;
    handleSetAngleFile(angle, file);
  };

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

  const handleQuickQuestionChip = (question: string) => {
    setChatText(question);
    chatInputRef.current?.focus();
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

    const reqAngles: DentalAngle[] =
      portal.requestedAngles && portal.requestedAngles.length > 0
        ? portal.requestedAngles
        : ['frontal'];
    const missingAnglesList = reqAngles.filter((angle) => !angleFiles[angle]);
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
    if (patientNote.trim()) {
      formData.append('patientNote', patientNote.trim());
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
        note: patientNote.trim(),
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

  const handleToggleChecklist = async (item: ChecklistItem) => {
    if (!token || !portal) return;
    const itemId = item._id || item.id;
    if (!itemId) return;
    try {
      setTogglingItemId(itemId);
      const res = await togglePatientChecklistItem(token, itemId, !item.completed);
      setPortal((prev) => (prev ? { ...prev, careChecklist: res.careChecklist } : prev));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update checklist item');
    } finally {
      setTogglingItemId(null);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !chatText.trim()) return;
    try {
      setSendingMsg(true);
      const res = await sendPatientMessage(token, chatText.trim());
      setPortal((prev) => (prev ? { ...prev, messages: res.messages } : prev));
      setChatText('');
      toast.success('Message sent');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not send message');
    } finally {
      setSendingMsg(false);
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

  if (authGate) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-sky-50/60 via-background to-teal-50/40 px-4 py-10 dark:from-slate-950 dark:via-background dark:to-slate-950">
        <div className="mx-auto max-w-md">
          <div className="mb-8 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-teal-500 text-white shadow-sm">
                <HeartPulse className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <p className="text-sm font-semibold text-foreground">Dental Follow-Up</p>
                <p className="text-[11px] text-muted-foreground">Protected Access</p>
              </div>
            </div>
            <Link
              href="/portal/login"
              className="text-xs font-medium text-sky-700 hover:underline dark:text-sky-300"
            >
              All follow-ups
            </Link>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl border border-border bg-surface p-6 shadow-elevated sm:p-7"
          >
            <div className="mb-5 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
                <Lock className="h-6 w-6" />
              </div>
              <h1 className="text-xl font-bold tracking-tight text-foreground">
                Hi, {authGate.patientName.split(' ')[0]}
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                This follow-up is password-protected. Please sign in to unlock your photos, checklist, and messages.
              </p>
            </div>

            {gateError && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300">
                {gateError}
              </div>
            )}

            <form onSubmit={handleGateLogin} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">
                  Username
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={gateUsername}
                    onChange={(e) => setGateUsername(e.target.value)}
                    placeholder="Your username, email, or phone"
                    className="h-11 pl-10"
                    autoComplete="username"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">
                  Password
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type={gateShowPass ? 'text' : 'password'}
                    value={gatePassword}
                    onChange={(e) => setGatePassword(e.target.value)}
                    placeholder="Enter password"
                    className="h-11 pl-10 pr-10"
                    autoComplete="current-password"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setGateShowPass((p) => !p)}
                    aria-label={gateShowPass ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground"
                  >
                    {gateShowPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                variant="teal"
                size="lg"
                loading={gateSubmitting}
                className="h-12 w-full rounded-2xl text-sm font-semibold"
              >
                Unlock Follow-Up
              </Button>
            </form>
          </motion.div>
        </div>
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

  const latestFeedback =
    portal.dentistFeedback && portal.dentistFeedback.length > 0
      ? portal.dentistFeedback[portal.dentistFeedback.length - 1]
      : null;

  const requestedAngles: DentalAngle[] =
    portal.requestedAngles && portal.requestedAngles.length > 0
      ? portal.requestedAngles
      : ['frontal'];

  const capturedCount = requestedAngles.filter((angle) => Boolean(angleFiles[angle])).length;
  const missingAngles = requestedAngles.filter((angle) => !angleFiles[angle]);
  const missingVideo = Boolean(portal.requireVideo && !videoFile);
  const canSubmit = missingAngles.length === 0 && !missingVideo && !submitting;
  const checklist: ChecklistItem[] = portal.careChecklist || [];
  const completedChecklistCount = checklist.filter((c) => c.completed).length;
  const checklistPct =
    checklist.length > 0 ? Math.round((completedChecklistCount / checklist.length) * 100) : 0;
  const messages: FollowUpMessage[] = portal.messages || [];
  const pastSubmissions = [...(portal.submissions || [])].sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
  );

  const TABS: { key: PortalTab; label: string; icon: React.ElementType; badge?: number }[] = [
    { key: 'submit', label: 'Submit', icon: Camera },
    {
      key: 'checklist',
      label: 'Checklist',
      icon: CheckSquare,
      badge: checklist.length - completedChecklistCount || undefined,
    },
    {
      key: 'messages',
      label: 'Messages',
      icon: MessageSquare,
      badge: messages.length || undefined,
    },
    {
      key: 'history',
      label: 'History',
      icon: History,
      badge: pastSubmissions.length || undefined,
    },
  ];

  const shellActiveView =
    activeTab === 'checklist'
      ? 'care'
      : activeTab === 'messages'
        ? 'messages'
        : 'checkins';

  return (
    <PatientShell
      activeView={shellActiveView}
      onSelectView={(view) => {
        if (hasSession) {
          if (view === 'checkins') {
            setActiveTab('submit');
            return;
          }
          router.push(view === 'overview' ? '/portal/dashboard' : `/portal/dashboard?view=${view}`);
          return;
        }
        // Magic-link mode (no login session): stay on /portal/[token] and switch tabs locally
        if (view === 'overview' || view === 'checkins') {
          setActiveTab(portal.status === 'photos_received' || portal.status === 'completed' ? 'history' : 'submit');
        } else if (view === 'care' || view === 'faq') {
          setActiveTab('checklist');
        } else if (view === 'messages') {
          setActiveTab('messages');
        }
      }}
      patientName={portal.patientName}
      username={getPatientSessionUsername() || portal.patientName}
      unreadCount={messages.filter((m) => m.sender === 'dentist').length}
      checklistRemaining={Math.max(0, checklist.length - completedChecklistCount)}
      onSignOut={handleSignOut}
    >
      <div className="mx-auto max-w-4xl">
        {/* Calm Header Banner */}
        <div className="mb-5 rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                {hasSession && (
                  <Link
                    href="/portal/dashboard"
                    className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    ← Back to Overview
                  </Link>
                )}
                {portal.dueDate && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
                    Due {formatDate(portal.dueDate)}
                  </span>
                )}
              </div>
              <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                Hi, {portal.patientName.split(' ')[0]}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Follow the simple steps below to send your check-in photos to your dentist.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3 rounded-xl border border-border bg-background px-4 py-2.5 sm:flex-col sm:items-end sm:gap-0.5">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Photos Ready
              </span>
              <span className="text-xl font-semibold tabular-nums text-teal-700 dark:text-teal-400">
                {Object.keys(angleFiles).length}/{requestedAngles.length || 0}
              </span>
            </div>
          </div>
        </div>

        {/* Visual Recovery Journey Stepper */}
        {(() => {
          const stepIndex = getJourneyStepIndex(portal.status, Boolean(submittedSummary));
          const isNeedsRetake = portal.status === 'needs_retake' && !submittedSummary;
          return (
            <div className="mb-5 rounded-2xl border border-border bg-surface px-4 py-3.5 shadow-sm">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Recovery Journey
                </p>
                <span
                  className={cn(
                    'text-[11px] font-semibold',
                    portal.status === 'completed'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : isNeedsRetake
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-teal-700 dark:text-teal-300',
                  )}
                >
                  {portal.status === 'completed'
                    ? 'All Done'
                    : isNeedsRetake
                      ? 'Retake Requested'
                      : `Step ${Math.min(stepIndex + 1, 4)} of 4`}
                </span>
              </div>

              <div className="relative flex items-start justify-between">
                {/* Connecting track */}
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
                          'flex h-7 w-7 items-center justify-center rounded-full border-2 text-[11px] font-bold transition-all',
                          isDone
                            ? portal.status === 'completed'
                              ? 'border-emerald-500 bg-emerald-500 text-white'
                              : 'border-teal-500 bg-teal-500 text-white'
                            : isRetakeStep
                              ? 'border-amber-500 bg-amber-50 text-amber-700 ring-4 ring-amber-500/15 dark:bg-amber-950/60 dark:text-amber-300'
                              : isCurrent
                                ? 'border-teal-600 bg-teal-700/10 text-teal-800 dark:border-teal-500 dark:bg-teal-500/15 dark:text-teal-300'
                                : 'border-border bg-surface text-muted-foreground',
                        )}
                      >
                        {isDone ? <CheckCircle2 className="h-3.5 w-3.5" /> : idx + 1}
                      </div>
                      <span
                        className={cn(
                          'text-[10px] font-semibold',
                          isDone
                            ? 'text-foreground'
                            : isRetakeStep
                              ? 'text-amber-700 dark:text-amber-300'
                              : isCurrent
                                ? 'text-sky-700 dark:text-sky-300'
                                : 'text-muted-foreground',
                        )}
                      >
                        {isRetakeStep ? 'Retake' : step.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* 4-Tab Mobile Navigation */}
        <div className="sticky top-2 z-20 mb-5 grid grid-cols-4 gap-1 rounded-2xl border border-border bg-surface/95 p-1 shadow-sm backdrop-blur-md">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-[11px] font-semibold transition-all',
                  active
                    ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950'
                    : 'text-muted-foreground hover:bg-surface-muted hover:text-foreground',
                )}
              >
                <div className="relative">
                  <Icon className="h-4 w-4" />
                  {tab.badge && tab.badge > 0 && !active ? (
                    <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-teal-600 px-1 text-[9px] font-bold text-white">
                      {tab.badge}
                    </span>
                  ) : null}
                </div>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: SUBMIT */}
        {activeTab === 'submit' && (
          <div className="space-y-4">
            {submittedSummary ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="rounded-3xl border border-teal-200 bg-surface p-7 text-center shadow-elevated dark:border-teal-800/70"
              >
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950">
                  <CheckCircle2 className="h-8 w-8" strokeWidth={1.75} />
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  Received safely
                </span>
                <h2 className="mt-3 text-xl font-bold tracking-tight text-foreground">
                  Thank you, {portal.patientName.split(' ')[0]}!
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Your dentist has received your update and will review it shortly.
                </p>

                <div className="mt-5 space-y-2 rounded-2xl border border-border bg-surface-muted/40 p-4 text-left text-sm">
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

                <div className="mt-5 flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={() => setActiveTab('checklist')}
                  >
                    Care Checklist
                  </Button>
                  <Button
                    type="button"
                    variant="teal"
                    className="flex-1"
                    onClick={() => setActiveTab('history')}
                  >
                    View History
                  </Button>
                </div>
              </motion.div>
            ) : portal.status === 'photos_received' ? (
              <div className="rounded-3xl border border-sky-200 bg-surface p-7 text-center shadow-card dark:border-sky-800/70">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
                  <Lock className="h-8 w-8" />
                </div>
                <h2 className="text-xl font-bold text-foreground">
                  Photos Received — Under Dentist Review
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                  You have already submitted this check-in. New photo uploads are locked until your dentist reviews your photos and requests a retake or a new check-in round.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                  <Button type="button" variant="outline" onClick={() => setActiveTab('history')}>
                    <History className="h-4 w-4" />
                    View Submitted Photos
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setActiveTab('checklist')}>
                    <CheckSquare className="h-4 w-4" />
                    Care Checklist
                  </Button>
                  <Button type="button" variant="teal" onClick={() => setActiveTab('messages')}>
                    <MessageSquare className="h-4 w-4" />
                    Message Dentist
                  </Button>
                </div>
              </div>
            ) : portal.status === 'completed' ? (
              <div className="rounded-3xl border border-emerald-200 bg-surface p-7 text-center shadow-card dark:border-emerald-800/70">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <CheckCircle2 className="h-9 w-9" />
                </div>
                <h2 className="text-xl font-bold tracking-tight text-foreground">
                  Follow-Up Completed
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Great news! Your dentist has reviewed your photos and marked this follow-up as complete.
                </p>
                {latestFeedback && (
                  <div className="mt-5 rounded-2xl border border-emerald-200/70 bg-emerald-50/60 p-4 text-left text-sm dark:border-emerald-800/60 dark:bg-emerald-950/40">
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                      Note from your dentist
                    </p>
                    <p className="text-foreground">{latestFeedback.message}</p>
                  </div>
                )}
              </div>
            ) : (
              <>
                {portal.status === 'needs_retake' && (
                  <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 shadow-sm dark:border-amber-700/70 dark:bg-amber-950/40">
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

                {portal.instructions && (
                  <div className="rounded-2xl border border-sky-200/80 bg-sky-50/70 p-4 dark:border-sky-800/70 dark:bg-sky-950/40">
                    <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                      Clinic Instructions
                    </p>
                    <p className="text-sm leading-relaxed text-foreground">{portal.instructions}</p>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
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
                          selected ? 'border-teal-400 dark:border-teal-600' : 'border-border',
                        )}
                      >
                        <div className="flex items-center gap-4">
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

                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setCameraAngle(angle)}
                                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-teal-700 active:scale-[0.99] dark:bg-teal-500 dark:text-slate-950"
                              >
                                <Camera className="h-3.5 w-3.5" />
                                {selected ? 'Retake Guided' : 'Guided Camera'}
                              </button>

                              <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 text-xs font-semibold text-sky-700 transition-colors hover:bg-sky-100 active:scale-[0.99] dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-950">
                                {selected ? 'Replace File' : 'Take / Upload Photo'}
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

                  {/* Video upload card */}
                  {portal.requireVideo || showOptionalVideo ? (
                    <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
                      <div className="flex items-start gap-2.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400">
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

                  {/* Pain Level Slider */}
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
                        className="pain-slider w-full"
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
                    <p className="mb-2 text-[11px] text-muted-foreground">
                      Tap quick options below to add or remove them:
                    </p>
                    <div className="mb-3 flex flex-wrap gap-1.5">
                      {SYMPTOM_CHIPS.map((chip) => {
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
                              'rounded-full border px-3 py-1.5 text-xs font-medium transition-all active:scale-[0.98]',
                              active
                                ? 'border-teal-500 bg-teal-50 text-teal-700 dark:border-teal-500 dark:bg-teal-950/60 dark:text-teal-300'
                                : 'border-border bg-surface-muted/40 text-muted-foreground hover:border-sky-300 hover:text-foreground',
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
                      placeholder="Mention any swelling, sensitivity to cold, loose sutures, or anything you'd like your dentist to know..."
                    />
                  </div>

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

                  {(missingAngles.length > 0 || missingVideo) && (
                    <div className="rounded-2xl border border-amber-300/80 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
                      <div className="flex items-start gap-2.5">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                        <div className="space-y-0.5">
                          <p className="font-semibold">
                            All requested photos are required before submitting ({capturedCount}/{requestedAngles.length} ready)
                          </p>
                          {missingAngles.length > 0 && (
                            <p className="text-amber-800/90 dark:text-amber-200/85">
                              Missing: {missingAngles.map((a) => getAngleLabel(a)).join(', ')}
                            </p>
                          )}
                          {missingVideo && (
                            <p className="text-amber-800/90 dark:text-amber-200/85">
                              Missing: Required short video clip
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
                    className="h-14 w-full rounded-2xl text-base font-semibold shadow-soft disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    {submitting
                      ? 'Sending Follow-Up…'
                      : missingAngles.length > 0
                        ? `Add ${missingAngles.length} remaining photo${missingAngles.length > 1 ? 's' : ''} to submit`
                        : missingVideo
                          ? 'Add required video to submit'
                          : 'Submit Follow-Up'}
                  </Button>
                </form>
              </>
            )}
          </div>
        )}

        {/* TAB 2: CHECKLIST */}
        {activeTab === 'checklist' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-foreground">Daily Care Checklist</h2>
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                  {checklistPct}%
                </span>
              </div>
              <p className="mb-3 text-xs text-muted-foreground">
                {checklist.length > 0 && checklistPct === 100
                  ? 'Wonderful job keeping up with your recovery care today!'
                  : `Check off each recovery step as you complete it today (${completedChecklistCount}/${checklist.length} done). Your progress syncs with your dentist.`}
              </p>

              <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-300',
                    checklistPct === 100
                      ? 'bg-emerald-500'
                      : 'bg-teal-700 dark:bg-teal-500',
                  )}
                  style={{ width: `${checklistPct}%` }}
                />
              </div>
            </div>

            {checklist.length > 0 && checklistPct === 100 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 shadow-sm dark:border-emerald-800/80 dark:bg-emerald-950/50"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-sm">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                    All Done Today!
                  </p>
                  <p className="text-xs text-emerald-800/90 dark:text-emerald-300/90">
                    You completed every care task on your list. Rest easy and keep healing well.
                  </p>
                </div>
              </motion.div>
            )}

            {checklist.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-surface/60 px-6 py-12 text-center">
                <CheckSquare className="mx-auto mb-2 h-8 w-8 text-muted-foreground/60" />
                <p className="text-sm font-semibold text-foreground">No care tasks assigned yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  If your dentist adds daily recovery tasks, they will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {checklist.map((item, idx) => {
                  const itemId = item._id || item.id || String(idx);
                  const busy = togglingItemId === itemId;
                  return (
                    <button
                      key={itemId}
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleChecklist(item)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-2xl border p-4 text-left shadow-sm transition-all active:scale-[0.99]',
                        item.completed
                          ? 'border-teal-300 bg-teal-50/70 dark:border-teal-800 dark:bg-teal-950/40'
                          : 'border-border bg-surface hover:border-sky-300',
                      )}
                    >
                      {busy ? (
                        <Loader2 className="h-5 w-5 shrink-0 animate-spin text-teal-600" />
                      ) : item.completed ? (
                        <CheckSquare className="h-5 w-5 shrink-0 text-teal-600 dark:text-teal-400" />
                      ) : (
                        <Square className="h-5 w-5 shrink-0 text-muted-foreground" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p
                          className={cn(
                            'text-sm font-medium',
                            item.completed ? 'text-teal-900 line-through dark:text-teal-200' : 'text-foreground',
                          )}
                        >
                          {item.label}
                        </p>
                        {item.completed && item.completedAt && (
                          <p className="mt-0.5 text-[10px] text-teal-700/80 dark:text-teal-300/80">
                            Completed {formatDate(item.completedAt, true)}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Calm safety tip box */}
            <div className="rounded-2xl border border-sky-200/80 bg-sky-50/60 p-4 dark:border-sky-800/70 dark:bg-sky-950/35">
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-300">
                  <PhoneCall className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-sky-900 dark:text-sky-200">
                    When to Call the Clinic
                  </h3>
                  <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-sky-800/90 dark:text-sky-200/85">
                    <li>• Pain or swelling that worsens after day 3</li>
                    <li>• Bleeding that continues after gentle gauze pressure</li>
                    <li>• Fever, chills, or difficulty swallowing or opening your jaw</li>
                  </ul>
                  <p className="mt-2 flex items-center gap-1 text-[11px] font-medium text-sky-700 dark:text-sky-300">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    For non-urgent questions, use the Messages tab anytime.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: MESSAGES */}
        {activeTab === 'messages' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
              <h2 className="text-base font-semibold text-foreground">Chat with Your Dentist</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Ask questions about pain, swelling, or recovery instructions anytime.
              </p>

              <div className="mt-4 max-h-[50vh] min-h-[240px] space-y-2.5 overflow-y-auto rounded-2xl border border-border bg-surface-muted/25 p-3.5">
                {messages.length === 0 ? (
                  <div className="flex h-48 flex-col items-center justify-center text-center">
                    <MessageSquare className="mb-2 h-7 w-7 text-muted-foreground/50" />
                    <p className="text-xs font-medium text-muted-foreground">
                      No messages yet. Say hello or ask your dentist a question below!
                    </p>
                  </div>
                ) : (
                  messages.map((msg, idx) => {
                    const isPatient = msg.sender === 'patient';
                    return (
                      <div
                        key={msg._id || idx}
                        className={cn('flex flex-col', isPatient ? 'items-end' : 'items-start')}
                      >
                        <div
                          className={cn(
                            'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm',
                            isPatient
                              ? 'rounded-br-md bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                              : 'rounded-bl-md border border-border bg-surface text-foreground',
                          )}
                        >
                          <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                        </div>
                        <span className="mt-1 px-1 text-[10px] text-muted-foreground">
                          {isPatient ? 'You' : 'Dental Clinic'} · {formatDate(msg.createdAt, true)}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick question chips */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {QUICK_QUESTION_CHIPS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleQuickQuestionChip(q)}
                    className="rounded-full border border-border bg-surface-muted/40 px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-teal-400 hover:bg-teal-50 hover:text-teal-700 dark:hover:bg-teal-950/50 dark:hover:text-teal-300"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSendMessage} className="mt-2.5 flex gap-2">
                <Input
                  ref={chatInputRef}
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Type a message to your dentist..."
                  className="flex-1"
                />
                <Button type="submit" variant="teal" loading={sendingMsg}>
                  <Send className="h-4 w-4" />
                  Send
                </Button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 4: HISTORY */}
        {activeTab === 'history' && (
          <div className="space-y-4">
            <div className="px-1">
              <h2 className="text-base font-semibold text-foreground">
                Past Submissions ({pastSubmissions.length})
              </h2>
              <p className="text-xs text-muted-foreground">
                Track your comfort over time and review photos you have previously shared.
              </p>
            </div>

            {pastSubmissions.length > 0 && (
              <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
                <div className="mb-3">
                  <h3 className="text-sm font-semibold text-foreground">Comfort & Pain Trend</h3>
                  <p className="text-xs text-muted-foreground">
                    Lower scores mean better comfort as you recover.
                  </p>
                </div>
                <PainTrendChart submissions={portal.submissions || []} />
              </div>
            )}

            {pastSubmissions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-surface/60 px-6 py-12 text-center">
                <History className="mx-auto mb-2 h-8 w-8 text-muted-foreground/60" />
                <p className="text-sm font-semibold text-foreground">No past submissions yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Once you submit your first set of photos, your timeline will appear here.
                </p>
              </div>
            ) : (
              pastSubmissions.map((sub, idx) => {
                const pMeta = getPainMeta(sub.painLevel);
                const photos = (sub.media || []).filter((m) => m.kind === 'image');
                return (
                  <div
                    key={sub._id || idx}
                    className="rounded-2xl border border-border bg-surface p-4 shadow-sm"
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          Update #{pastSubmissions.length - idx}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(sub.submittedAt, true)}
                        </p>
                      </div>
                      {sub.painLevel ? (
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                            pMeta.bgClass,
                            pMeta.colorClass,
                            pMeta.borderClass,
                          )}
                        >
                          <span>{pMeta.emoji}</span>
                          {sub.painLevel}/10
                        </span>
                      ) : null}
                    </div>

                    {sub.patientNote && (
                      <p className="mb-3 rounded-xl bg-surface-muted/40 p-2.5 text-xs leading-relaxed text-foreground">
                        {sub.patientNote}
                      </p>
                    )}

                    {photos.length > 0 && (
                      <div className="grid grid-cols-3 gap-2">
                        {photos.map((photo, pIdx) => (
                          <div
                            key={photo._id || pIdx}
                            className="relative aspect-square overflow-hidden rounded-xl border border-border bg-slate-950/5"
                          >
                            <img
                              src={getMediaUrl(photo.url)}
                              alt={getAngleLabel(photo.angle)}
                              className="h-full w-full object-cover"
                            />
                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 to-transparent p-1.5">
                              <p className="truncate text-[10px] font-medium text-white">
                                {getAngleLabel(photo.angle)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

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
    </PatientShell>
  );
}
