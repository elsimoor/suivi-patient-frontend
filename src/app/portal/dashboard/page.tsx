'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Calendar,
  CalendarCheck2,
  Camera,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  Circle,
  ClipboardCheck,
  Clock,
  Eye,
  EyeOff,
  HeartPulse,
  Loader2,
  Lock,
  MessageSquare,
  MessageSquareHeart,
  PhoneCall,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Square,
  Stethoscope,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { StatusBadge } from '@/components/StatusBadge';
import { PainTrendChart } from '@/components/PainTrendChart';
import { PatientShell, type PatientView } from '@/components/PatientShell';
import {
  clearPatientSession,
  getMyPortalFollowUps,
  getPatientSessionToken,
  getPatientSessionUsername,
  patientLogin,
  sendPatientMessage,
  togglePatientChecklistItem,
} from '@/lib/api';
import {
  getAngleLabel,
  type FollowUpMessage,
  type FollowUpSubmission,
  type PortalFollowUp,
} from '@/lib/types';
import { cn, formatDate, formatRelativeTime, getPainMeta } from '@/lib/utils';

const QUICK_QUESTIONS = [
  'Is mild swelling normal?',
  'When can I brush normally?',
  'Can I eat solid food?',
  'I need to reschedule',
];

const FAQ_ITEMS = [
  {
    id: 'swelling',
    title: 'Swelling & Recovery Timeline',
    summary: 'What to expect during the first few days of healing.',
    content:
      'Mild swelling and tenderness usually peak around 48 to 72 hours after treatment and gradually improve over the next several days. Use a cold compress wrapped in a soft cloth for 15–20 minutes at a time during the first 24 hours, and keep your head slightly elevated when resting.',
  },
  {
    id: 'brushing',
    title: 'Brushing & Gentle Rinsing',
    summary: 'How to keep your mouth clean without irritating healing tissue.',
    content:
      'Continue brushing your other teeth gently using a soft-bristled toothbrush. Avoid vigorous brushing directly over the treated site for the first couple of days. Starting 24 hours after your visit, rinse gently with warm salt water (1/2 teaspoon salt in a glass of warm water) after meals and before bed.',
  },
  {
    id: 'eating',
    title: 'Eating & Drinking',
    summary: 'Safe foods, textures, and hydration tips while healing.',
    content:
      'Stick to soft, lukewarm or cool foods such as yogurt, smoothies (with a spoon, avoid straws), scrambled eggs, mashed vegetables, and soups. Chew on the opposite side of your mouth and avoid crunchy, spicy, sticky, or very hot foods until your dentist confirms it is safe to resume normal eating.',
  },
  {
    id: 'pain',
    title: 'Pain & Comfort Tips',
    summary: 'Managing mild discomfort and tracking your pain score.',
    content:
      'Take any prescribed or dentist-recommended medication exactly as directed. Mild soreness should steadily decrease day by day. Logging your pain score in your check-ins helps your dentist track your comfort and adjust your care plan early if needed.',
  },
  {
    id: 'photos',
    title: 'Taking Clear Follow-Up Photos',
    summary: 'Simple tips for accurate remote dental review.',
    content:
      'Stand near a window or turn on a bright overhead light so your teeth and gums are evenly lit. Hold your phone steady, use the rear camera if possible, and gently retract your cheek or lip with clean fingers so the treated area is clearly visible without blur.',
  },
];

function getCountdownLabel(dueDate?: string | null): { text: string; urgent: boolean } | null {
  if (!dueDate) return null;
  const due = new Date(dueDate);
  if (Number.isNaN(due.getTime())) return null;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfDue = new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime();
  const diffDays = Math.round((startOfDue - startOfToday) / 86400000);

  if (diffDays < 0) {
    const days = Math.abs(diffDays);
    return { text: `Overdue by ${days} ${days === 1 ? 'day' : 'days'}`, urgent: true };
  }
  if (diffDays === 0) return { text: 'Due today', urgent: true };
  if (diffDays === 1) return { text: 'Due tomorrow', urgent: false };
  return { text: `Due in ${diffDays} days`, urgent: false };
}

function getFirstName(fullName?: string | null): string {
  if (!fullName) return 'there';
  const cleaned = fullName.trim().replace(/^@/, '');
  if (!cleaned) return 'there';
  const first = cleaned.split(/[\s._-]+/)[0];
  return first ? first.charAt(0).toUpperCase() + first.slice(1) : 'there';
}

export default function PatientLoginPage() {
  const router = useRouter();
  const [nextPath, setNextPath] = useState<string | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [sessionUser, setSessionUser] = useState<string | null>(null);
  const [followUps, setFollowUps] = useState<PortalFollowUp[]>([]);
  const [activeView, setActiveView] = useState<PatientView>('overview');

  // Interactive dashboard state
  const [togglingItemKey, setTogglingItemKey] = useState<string | null>(null);
  const [selectedThreadId, setSelectedThreadId] = useState<string>('');
  const [draftMessage, setDraftMessage] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [openFaqId, setOpenFaqId] = useState<string>('swelling');

  useEffect(() => {
    let active = true;
    let targetNext: string | null = null;
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const nextParam = sp.get('next');
      if (nextParam && nextParam.startsWith('/portal/') && !nextParam.startsWith('/portal/login')) {
        targetNext = nextParam;
        setNextPath(nextParam);
      }
      const viewParam = sp.get('view');
      if (
        viewParam === 'overview' ||
        viewParam === 'checkins' ||
        viewParam === 'care' ||
        viewParam === 'messages' ||
        viewParam === 'faq'
      ) {
        setActiveView(viewParam);
      }
      const userHint = sp.get('username');
      if (userHint) setUsername(userHint);
    }

    async function restoreSession() {
      const token = getPatientSessionToken();
      if (!token) {
        router.replace('/portal/login');
        return;
      }
      try {
        const res = await getMyPortalFollowUps();
        if (active) {
          if (targetNext) {
            router.replace(targetNext);
            return;
          }
          setSessionUser(res.username || getPatientSessionUsername() || 'Patient');
          setFollowUps(res.followUps || []);
        }
      } catch {
        clearPatientSession();
        router.replace('/portal/login');
      } finally {
        if (active) setCheckingSession(false);
      }
    }
    restoreSession();
    return () => {
      active = false;
    };
  }, [router]);

  // Keep selected chat thread valid whenever followUps change
  useEffect(() => {
    if (followUps.length === 0) {
      setSelectedThreadId('');
      return;
    }
    const stillExists = followUps.some((f) => f._id === selectedThreadId);
    if (!stillExists) {
      const preferred =
        followUps.find((f) => (f.messages?.length || 0) > 0) ||
        followUps.find((f) => f.status !== 'completed') ||
        followUps[0];
      setSelectedThreadId(preferred._id);
    }
  }, [followUps, selectedThreadId]);

  // Derived recovery metrics
  const derived = useMemo(() => {
    const activeFollowUps = followUps.filter((f) => f.status !== 'completed');
    const retakeFollowUps = followUps.filter((f) => f.status === 'needs_retake');

    const primaryActive =
      retakeFollowUps[0] ||
      [...activeFollowUps].sort((a, b) => {
        const ad = a.dueDate ? new Date(a.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
        const bd = b.dueDate ? new Date(b.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
        return ad - bd;
      })[0] ||
      followUps[0] ||
      null;

    const allSubmissions: FollowUpSubmission[] = followUps
      .flatMap((f) => f.submissions || [])
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());

    const latestPainSubmission = allSubmissions.find(
      (s) => typeof s.painLevel === 'number' && s.painLevel > 0,
    );
    const latestPain = latestPainSubmission?.painLevel ?? null;

    let totalTasks = 0;
    let doneTasks = 0;
    for (const fu of followUps) {
      const list = fu.careChecklist || [];
      totalTasks += list.length;
      doneTasks += list.filter((item) => item.completed).length;
    }
    const remainingTasks = Math.max(0, totalTasks - doneTasks);
    const checklistPct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

    let totalMessages = 0;
    let unreadFromDentist = 0;
    let latestDentistMsg: {
      followUpId: string;
      followUpName: string;
      message: FollowUpMessage;
    } | null = null;

    for (const fu of followUps) {
      const msgs = fu.messages || [];
      totalMessages += msgs.length;
      for (const m of msgs) {
        if (m.sender === 'dentist') {
          if (m.read === false) unreadFromDentist += 1;
          if (
            !latestDentistMsg ||
            new Date(m.createdAt).getTime() >
              new Date(latestDentistMsg.message.createdAt).getTime()
          ) {
            latestDentistMsg = {
              followUpId: fu._id,
              followUpName: fu.patientName,
              message: m,
            };
          }
        }
      }
    }

    const patientFullName = followUps[0]?.patientName || sessionUser || 'Patient';
    const firstName = getFirstName(patientFullName);
    const nextDueCountdown = getCountdownLabel(primaryActive?.dueDate);

    return {
      activeFollowUps,
      retakeFollowUps,
      primaryActive,
      allSubmissions,
      latestPain,
      totalTasks,
      doneTasks,
      remainingTasks,
      checklistPct,
      totalMessages,
      unreadFromDentist,
      latestDentistMsg,
      patientFullName,
      firstName,
      nextDueCountdown,
    };
  }, [followUps, sessionUser]);

  const selectedThread = useMemo(
    () => followUps.find((f) => f._id === selectedThreadId) || followUps[0] || null,
    [followUps, selectedThreadId],
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!username.trim() || !password) {
      setError('Please enter both your username and password.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await patientLogin(username.trim(), password);
      setPassword('');
      if (res.role === 'dentist' && res.dentistToken) {
        toast.success(`Welcome back, ${res.displayName || 'Doctor'}!`);
        router.replace('/dashboard');
        return;
      }
      toast.success('Signed in to your recovery space');
      if (nextPath) {
        router.replace(nextPath);
        return;
      }
      setSessionUser(res.username || username.trim());
      setFollowUps(res.followUps || []);
      setActiveView('overview');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Invalid credentials. Please check your username and password.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = () => {
    clearPatientSession();
    setSessionUser(null);
    setFollowUps([]);
    setPassword('');
    setError(null);
    setActiveView('overview');
    toast.success('Signed out');
    router.replace('/portal/login');
  };

  const handleToggleChecklist = async (
    followUp: PortalFollowUp,
    itemId: string | undefined,
    nextCompleted: boolean,
  ) => {
    if (!followUp.magicToken) {
      toast.error('Unable to update this task right now.');
      return;
    }
    if (!itemId) {
      toast.error('Task identifier missing.');
      return;
    }

    const key = `${followUp._id}:${itemId}`;
    setTogglingItemKey(key);
    try {
      const res = await togglePatientChecklistItem(followUp.magicToken, itemId, nextCompleted);
      setFollowUps((prev) =>
        prev.map((fu) =>
          fu._id === followUp._id ? { ...fu, careChecklist: res.careChecklist } : fu,
        ),
      );
      toast.success(nextCompleted ? 'Task marked complete' : 'Task marked incomplete');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update checklist task');
    } finally {
      setTogglingItemKey(null);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend ?? draftMessage).trim();
    if (!text) return;
    if (!selectedThread || !selectedThread.magicToken) {
      toast.error('Select an active follow-up thread to send a message.');
      return;
    }

    setSendingMessage(true);
    try {
      const res = await sendPatientMessage(selectedThread.magicToken, text);
      setFollowUps((prev) =>
        prev.map((fu) =>
          fu._id === selectedThread._id ? { ...fu, messages: res.messages } : fu,
        ),
      );
      if (!textToSend) setDraftMessage('');
      toast.success('Message sent to your dentist');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send message');
    } finally {
      setSendingMessage(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 py-12 text-center">
        <Loader2 className="h-7 w-7 animate-spin text-teal-600 dark:text-teal-400" />
        <p className="mt-3 text-sm text-muted-foreground">Loading your patient portal…</p>
      </div>
    );
  }

  // Logged-out Sign In View
  if (!sessionUser) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-sky-50/60 via-background to-teal-50/40 px-4 py-8 dark:from-slate-950 dark:via-background dark:to-slate-950">
        <div className="mx-auto max-w-md">
          <header className="mb-8 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-teal-500 text-white shadow-soft">
                <HeartPulse className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <p className="text-sm font-semibold text-foreground">Dental Follow-Up</p>
                <p className="text-[11px] text-muted-foreground">Patient Portal</p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1 rounded-full border border-teal-200/80 bg-teal-50 px-2.5 py-1 text-[11px] font-medium text-teal-700 dark:border-teal-800/70 dark:bg-teal-950/60 dark:text-teal-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Private
            </span>
          </header>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="rounded-3xl border border-border bg-surface p-6 shadow-elevated sm:p-7"
          >
            <div className="mb-6 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
                <Lock className="h-6 w-6" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Welcome Back
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Sign in with the credentials provided by your dental clinic to view your follow-ups and care checklist.
              </p>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="patient-username"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Username, Email, or Phone
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="patient-username"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. sarah.benali or +2126..."
                    className="h-11 pl-10"
                    autoFocus
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="patient-password"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="patient-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="h-11 pl-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                variant="teal"
                size="lg"
                loading={submitting}
                className="h-12 w-full rounded-2xl text-sm font-semibold shadow-soft"
              >
                Sign In to My Follow-Ups
              </Button>
            </form>

            <p className="mt-5 text-center text-xs text-muted-foreground">
              Use the username and password provided by your dentist.
            </p>

            {/* Dental Trust Badges */}
            <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl border border-border/80 bg-surface-muted/35 p-3 text-center">
              <div className="flex flex-col items-center gap-1">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400">
                  <ShieldCheck className="h-3.5 w-3.5" />
                </div>
                <span className="text-[10px] font-semibold leading-tight text-foreground">
                  Private &amp; Encrypted
                </span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
                  <Stethoscope className="h-3.5 w-3.5" />
                </div>
                <span className="text-[10px] font-semibold leading-tight text-foreground">
                  Direct to Your Dentist
                </span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <Smartphone className="h-3.5 w-3.5" />
                </div>
                <span className="text-[10px] font-semibold leading-tight text-foreground">
                  No App Needed
                </span>
              </div>
            </div>

            <div className="mt-4 border-t border-border/70 pt-4 text-center">
              <Link
                href="/login"
                className="text-xs font-medium text-sky-600 hover:underline dark:text-sky-400"
              >
                Are you the dentist? Sign in to Dashboard →
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  // Authenticated Patient Recovery Dashboard
  const painMeta = getPainMeta(derived.latestPain);

  return (
    <PatientShell
      activeView={activeView}
      onSelectView={setActiveView}
      patientName={derived.patientFullName}
      username={sessionUser}
      unreadCount={derived.unreadFromDentist}
      checklistRemaining={derived.remainingTasks}
      onSignOut={handleSignOut}
    >
      <AnimatePresence mode="wait">
        {/* VIEW 1: OVERVIEW */}
        {activeView === 'overview' && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* Welcome Hero Card */}
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-sky-600 via-sky-600 to-teal-500 p-6 text-white shadow-elevated sm:p-8">
              <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-teal-300/20 blur-2xl" />

              <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-semibold backdrop-blur-sm">
                      <Sparkles className="h-3.5 w-3.5" />
                      My Recovery Space
                    </span>
                    {derived.nextDueCountdown && (
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold backdrop-blur-sm',
                          derived.nextDueCountdown.urgent
                            ? 'bg-amber-400/95 text-slate-900'
                            : 'bg-white/20 text-white',
                        )}
                      >
                        <Clock className="h-3.5 w-3.5" />
                        {derived.nextDueCountdown.text}
                      </span>
                    )}
                  </div>

                  <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                    Welcome back, {derived.firstName}
                  </h1>
                  <p className="max-w-xl text-sm text-sky-50/95">
                    {derived.activeFollowUps.length > 0
                      ? 'Keep your dentist updated on your healing progress, check off today’s care steps, or send a quick question anytime.'
                      : 'You are all caught up on your dental follow-ups. Check your aftercare tips or review past check-ins anytime.'}
                  </p>
                </div>

                {derived.primaryActive?.magicToken && (
                  <Link
                    href={`/portal/${derived.primaryActive.magicToken}`}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-sky-700 shadow-md transition-transform hover:scale-[1.02] hover:bg-sky-50"
                  >
                    Open Active Check-In
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
            </section>

            {/* Needs Retake Banner */}
            {derived.retakeFollowUps.length > 0 && (
              <div className="flex flex-col gap-3 rounded-2xl border border-amber-300/90 bg-amber-50 p-4 shadow-sm dark:border-amber-700/70 dark:bg-amber-950/50 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                    <Camera className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                      New Photo Requested by Your Dentist
                    </p>
                    <p className="mt-0.5 text-xs text-amber-800/90 dark:text-amber-300/90">
                      {derived.retakeFollowUps.length === 1
                        ? `Your dentist requested a clearer retake for ${derived.retakeFollowUps[0].patientName}.`
                        : `${derived.retakeFollowUps.length} follow-ups need updated photos for clearer review.`}
                    </p>
                  </div>
                </div>
                {derived.retakeFollowUps[0].magicToken && (
                  <Link
                    href={`/portal/${derived.retakeFollowUps[0].magicToken}`}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-amber-700"
                  >
                    Retake Photos
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            )}

            {/* 4 KPI Cards */}
            <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <div className="rounded-2xl border border-border bg-surface p-4 shadow-card">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    Active Check-Ins
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
                    <CalendarCheck2 className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 text-2xl font-bold text-foreground">
                  {derived.activeFollowUps.length}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {followUps.length} total {followUps.length === 1 ? 'follow-up' : 'follow-ups'}
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-surface p-4 shadow-card">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    Care Plan Done
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400">
                    <ClipboardCheck className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 text-2xl font-bold text-foreground">
                  {derived.totalTasks > 0 ? `${derived.checklistPct}%` : '—'}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {derived.totalTasks > 0
                    ? `${derived.doneTasks}/${derived.totalTasks} tasks complete`
                    : 'No tasks assigned'}
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-surface p-4 shadow-card">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    Latest Pain Score
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                    <Activity className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 text-2xl font-bold text-foreground">
                  {derived.latestPain !== null ? `${derived.latestPain}/10` : '—'}
                </p>
                <p className={cn('mt-0.5 text-[11px] font-medium', painMeta.colorClass)}>
                  {derived.latestPain !== null ? painMeta.label : 'No score logged yet'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveView('messages')}
                className="rounded-2xl border border-border bg-surface p-4 text-left shadow-card transition-colors hover:border-sky-300 dark:hover:border-sky-700"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">Messages</span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                    <MessageSquareHeart className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 text-2xl font-bold text-foreground">
                  {derived.totalMessages}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {derived.unreadFromDentist > 0
                    ? `${derived.unreadFromDentist} unread reply`
                    : 'Tap to chat with clinic'}
                </p>
              </button>
            </section>

            {/* Pain Trend Chart */}
            {derived.allSubmissions.length > 0 && (
              <section className="rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-6">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-foreground">
                      Pain &amp; Recovery Trend
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Track how your comfort level improves across your check-ins.
                    </p>
                  </div>
                </div>
                <PainTrendChart submissions={derived.allSubmissions} />
              </section>
            )}

            {/* Quick Daily Checklist + Latest Message */}
            <section className="grid gap-5 lg:grid-cols-2">
              {/* Quick Daily Checklist */}
              <div className="rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-6">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-foreground">
                      Quick Daily Checklist
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Tap any item to update your progress immediately.
                    </p>
                  </div>
                  {derived.totalTasks > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveView('care')}
                      className="shrink-0 text-xs font-semibold text-teal-600 hover:underline dark:text-teal-400"
                    >
                      View all →
                    </button>
                  )}
                </div>

                {derived.totalTasks === 0 ? (
                  <div className="rounded-2xl border border-dashed border-border bg-surface-muted/30 px-4 py-8 text-center">
                    <ClipboardCheck className="mx-auto h-7 w-7 text-muted-foreground/60" />
                    <p className="mt-2 text-xs font-medium text-muted-foreground">
                      No daily care tasks assigned yet.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {followUps
                      .flatMap((fu) =>
                        (fu.careChecklist || []).map((item, idx) => ({
                          fu,
                          item,
                          itemId: item._id || item.id,
                          key: `${fu._id}:${item._id || item.id || idx}`,
                        })),
                      )
                      .slice(0, 6)
                      .map(({ fu, item, itemId, key }) => {
                        const busy = togglingItemKey === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            disabled={busy || !fu.magicToken || !itemId}
                            onClick={() =>
                              handleToggleChecklist(fu, itemId, !item.completed)
                            }
                            className={cn(
                              'flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition-all',
                              item.completed
                                ? 'border-emerald-200/80 bg-emerald-50/70 dark:border-emerald-800/60 dark:bg-emerald-950/35'
                                : 'border-border bg-surface-muted/25 hover:border-teal-300 dark:hover:border-teal-700',
                            )}
                          >
                            {busy ? (
                              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-teal-600" />
                            ) : item.completed ? (
                              <CheckSquare className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Square className="h-4 w-4 shrink-0 text-slate-400" />
                            )}
                            <span
                              className={cn(
                                'flex-1 text-sm font-medium',
                                item.completed
                                  ? 'text-emerald-800 line-through opacity-80 dark:text-emerald-300'
                                  : 'text-foreground',
                              )}
                            >
                              {item.label}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                )}
              </div>

              {/* Latest Message from Dentist */}
              <div className="flex flex-col rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-6">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-foreground">
                      Latest Message from Dentist
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Direct clinical notes and replies from your care team.
                    </p>
                  </div>
                </div>

                {derived.latestDentistMsg ? (
                  <div className="flex flex-1 flex-col justify-between gap-4">
                    <div className="rounded-2xl border border-sky-200/80 bg-sky-50/60 p-4 dark:border-sky-800/60 dark:bg-sky-950/40">
                      <div className="mb-2 flex items-center justify-between gap-2 text-[11px]">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-sky-700 dark:text-sky-300">
                          <Stethoscope className="h-3.5 w-3.5" />
                          Your Dentist
                        </span>
                        <span className="text-muted-foreground">
                          {formatRelativeTime(derived.latestDentistMsg.message.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed text-foreground">
                        {derived.latestDentistMsg.message.text}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (derived.latestDentistMsg) {
                          setSelectedThreadId(derived.latestDentistMsg.followUpId);
                        }
                        setActiveView('messages');
                      }}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Open Messages &amp; Reply
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-surface-muted/30 px-4 py-8 text-center">
                    <MessageSquareHeart className="h-7 w-7 text-muted-foreground/60" />
                    <p className="text-xs font-medium text-muted-foreground">
                      No messages from your dentist yet. Have a question about your recovery?
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveView('messages')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-700"
                    >
                      Ask a Question
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </section>
          </motion.div>
        )}

        {/* VIEW 2: CHECK-INS */}
        {activeView === 'checkins' && (
          <motion.div
            key="checkins"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                My Follow-Ups
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Open any check-in below to upload photos, log your pain score, or review dentist feedback.
              </p>
            </div>

            {followUps.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-border bg-surface/70 px-6 py-14 text-center">
                <CalendarCheck2 className="mx-auto h-9 w-9 text-muted-foreground/60" />
                <p className="mt-3 text-sm font-semibold text-foreground">No follow-ups found</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  When your dentist assigns a new remote check-in, it will appear right here.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {followUps.map((fu) => {
                  const checklist = fu.careChecklist || [];
                  const doneCount = checklist.filter((c) => c.completed).length;
                  const pct =
                    checklist.length > 0 ? Math.round((doneCount / checklist.length) * 100) : 0;
                  const subCount = fu.submissions?.length ?? fu.submissionsCount ?? 0;
                  const msgCount = fu.messages?.length || 0;
                  const tokenHref = fu.magicToken ? `/portal/${fu.magicToken}` : '#';

                  return (
                    <div
                      key={fu._id}
                      className="flex flex-col rounded-3xl border border-border bg-surface p-5 shadow-card transition-all hover:border-sky-300 dark:hover:border-sky-700"
                    >
                      <div className="mb-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h2 className="truncate text-base font-bold text-foreground">
                            {fu.patientName}
                          </h2>
                          {fu.dueDate && (
                            <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                              <Calendar className="h-3.5 w-3.5" />
                              Due {formatDate(fu.dueDate)}
                            </p>
                          )}
                        </div>
                        <StatusBadge status={fu.status} />
                      </div>

                      {fu.requestedAngles && fu.requestedAngles.length > 0 && (
                        <div className="mb-4 flex flex-wrap gap-1.5">
                          {fu.requestedAngles.map((angle) => (
                            <span
                              key={angle}
                              className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                            >
                              {getAngleLabel(angle)}
                            </span>
                          ))}
                        </div>
                      )}

                      {checklist.length > 0 && (
                        <div className="mb-4">
                          <div className="mb-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
                            <span className="inline-flex items-center gap-1 font-medium">
                              <CheckSquare className="h-3 w-3 text-teal-600 dark:text-teal-400" />
                              Care Checklist
                            </span>
                            <span className="font-semibold text-foreground">
                              {doneCount}/{checklist.length} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                            <div
                              className={cn(
                                'h-full rounded-full transition-all',
                                pct === 100 ? 'bg-emerald-500' : 'bg-teal-500',
                              )}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      )}

                      <div className="mt-auto flex items-center justify-between border-t border-border/70 pt-3.5">
                        <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <Camera className="h-3.5 w-3.5" />
                            {subCount} {subCount === 1 ? 'submission' : 'submissions'}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="h-3.5 w-3.5" />
                            {msgCount}
                          </span>
                        </div>

                        <Link
                          href={tokenHref}
                          className={cn(
                            'inline-flex h-9 items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950',
                            !fu.magicToken && 'pointer-events-none opacity-50',
                          )}
                        >
                          Open Check-In
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* VIEW 3: CARE PLAN */}
        {activeView === 'care' && (
          <motion.div
            key="care"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Daily Care Plan &amp; Progress
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Follow your personalized dental aftercare checklist and mark each task as you complete it.
              </p>
            </div>

            {/* Overall Progress Card */}
            <div className="rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                    Overall Progress
                  </p>
                  <p className="mt-1 text-2xl font-bold text-foreground">
                    {derived.totalTasks > 0
                      ? `${derived.doneTasks} of ${derived.totalTasks} tasks complete (${derived.checklistPct}%)`
                      : 'No care tasks assigned yet'}
                  </p>
                </div>
                {derived.totalTasks > 0 && derived.checklistPct === 100 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    All Tasks Complete Today!
                  </span>
                )}
              </div>

              {derived.totalTasks > 0 && (
                <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-surface-muted">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all duration-300',
                      derived.checklistPct === 100
                        ? 'bg-emerald-500'
                        : 'bg-gradient-to-r from-sky-500 to-teal-500',
                    )}
                    style={{ width: `${derived.checklistPct}%` }}
                  />
                </div>
              )}
            </div>

            {/* Celebration state when 100% */}
            {derived.totalTasks > 0 && derived.checklistPct === 100 && (
              <div className="rounded-3xl border border-emerald-200 bg-emerald-50/80 p-5 text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold">All Tasks Complete Today!</h2>
                    <p className="mt-0.5 text-xs opacity-90">
                      Great job staying consistent with your aftercare routine. Rest well and keep your next check-in on track.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Grouped checklists by follow-up */}
            {followUps.filter((f) => (f.careChecklist?.length || 0) > 0).length === 0 ? (
              <div className="rounded-3xl border border-dashed border-border bg-surface/70 px-6 py-12 text-center">
                <ClipboardCheck className="mx-auto h-9 w-9 text-muted-foreground/60" />
                <p className="mt-3 text-sm font-semibold text-foreground">
                  Your care checklist is empty
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Once your dentist adds post-treatment tasks, they will show up here.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {followUps
                  .filter((f) => (f.careChecklist?.length || 0) > 0)
                  .map((fu) => {
                    const list = fu.careChecklist || [];
                    const done = list.filter((i) => i.completed).length;
                    return (
                      <section
                        key={fu._id}
                        className="rounded-3xl border border-border bg-surface p-5 shadow-card"
                      >
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h2 className="text-base font-bold text-foreground">
                              {fu.patientName}
                            </h2>
                            <p className="text-xs text-muted-foreground">
                              {done}/{list.length} completed
                            </p>
                          </div>
                          <StatusBadge status={fu.status} />
                        </div>

                        <div className="space-y-2.5">
                          {list.map((item, idx) => {
                            const itemId = item._id || item.id;
                            const key = `${fu._id}:${itemId || idx}`;
                            const busy = togglingItemKey === key;
                            return (
                              <button
                                key={key}
                                type="button"
                                disabled={busy || !fu.magicToken || !itemId}
                                onClick={() =>
                                  handleToggleChecklist(fu, itemId, !item.completed)
                                }
                                className={cn(
                                  'flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-all',
                                  item.completed
                                    ? 'border-emerald-200/80 bg-emerald-50/70 dark:border-emerald-800/60 dark:bg-emerald-950/35'
                                    : 'border-border bg-surface-muted/20 hover:border-teal-300 dark:hover:border-teal-700',
                                )}
                              >
                                {busy ? (
                                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-teal-600" />
                                ) : item.completed ? (
                                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                  <Circle className="h-5 w-5 shrink-0 text-slate-400" />
                                )}
                                <div className="min-w-0 flex-1">
                                  <p
                                    className={cn(
                                      'text-sm font-medium',
                                      item.completed
                                        ? 'text-emerald-800 line-through opacity-80 dark:text-emerald-300'
                                        : 'text-foreground',
                                    )}
                                  >
                                    {item.label}
                                  </p>
                                  {item.completed && item.completedAt && (
                                    <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80">
                                      Completed {formatRelativeTime(item.completedAt)}
                                    </p>
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </section>
                    );
                  })}
              </div>
            )}

            {/* Gentle Hygiene Reminders */}
            <section className="rounded-3xl border border-teal-200/80 bg-teal-50/60 p-5 dark:border-teal-800/60 dark:bg-teal-950/30">
              <h3 className="text-sm font-bold text-teal-900 dark:text-teal-200">
                Gentle Daily Reminders
              </h3>
              <ul className="mt-2.5 grid gap-2 text-xs text-teal-900/85 dark:text-teal-200/85 sm:grid-cols-2">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                  Use a soft-bristled brush and gentle circular motions.
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                  Rinse gently with warm salt water after meals.
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                  Stay hydrated with cool or lukewarm water throughout the day.
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                  Avoid smoking, alcohol, and drinking through straws while healing.
                </li>
              </ul>
            </section>
          </motion.div>
        )}

        {/* VIEW 4: MESSAGES */}
        {activeView === 'messages' && (
          <motion.div
            key="messages"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Direct Clinic Chat
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Send a quick question to your dentist or tap a suggestion below.
              </p>
            </div>

            {followUps.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-border bg-surface/70 px-6 py-12 text-center">
                <MessageSquareHeart className="mx-auto h-9 w-9 text-muted-foreground/60" />
                <p className="mt-3 text-sm font-semibold text-foreground">No active threads yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Once you have a follow-up assigned, you can message your clinic directly here.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Thread selector if multiple */}
                {followUps.length > 1 && (
                  <div className="flex flex-wrap gap-2">
                    {followUps.map((fu) => {
                      const active = fu._id === selectedThread?._id;
                      return (
                        <button
                          key={fu._id}
                          type="button"
                          onClick={() => setSelectedThreadId(fu._id)}
                          className={cn(
                            'inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
                            active
                              ? 'border-sky-600 bg-sky-600 text-white'
                              : 'border-border bg-surface text-foreground hover:border-sky-300 dark:hover:border-sky-700',
                          )}
                        >
                          <span>{fu.patientName}</span>
                          <span
                            className={cn(
                              'rounded-full px-1.5 py-0.5 text-[10px]',
                              active ? 'bg-white/25 text-white' : 'bg-surface-muted text-muted-foreground',
                            )}
                          >
                            {fu.messages?.length || 0}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {selectedThread && (
                  <div className="overflow-hidden rounded-3xl border border-border bg-surface shadow-card">
                    {/* Thread header */}
                    <div className="flex items-center justify-between border-b border-border/80 bg-surface-muted/30 px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-teal-500 text-white">
                          <Stethoscope className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-foreground">
                            {selectedThread.patientName}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            Direct message with your dental team
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={selectedThread.status} />
                    </div>

                    {/* Message history */}
                    <div className="max-h-[400px] min-h-[240px] space-y-3 overflow-y-auto p-5">
                      {(selectedThread.messages || []).length === 0 ? (
                        <div className="flex h-48 flex-col items-center justify-center text-center">
                          <MessageSquareHeart className="h-8 w-8 text-muted-foreground/50" />
                          <p className="mt-2 text-xs font-medium text-muted-foreground">
                            No messages yet. Say hello or tap a quick question below!
                          </p>
                        </div>
                      ) : (
                        (selectedThread.messages || []).map((msg, idx) => {
                          const isPatient = msg.sender === 'patient';
                          return (
                            <div
                              key={msg._id || `${msg.createdAt}-${idx}`}
                              className={cn(
                                'flex flex-col',
                                isPatient ? 'items-end' : 'items-start',
                              )}
                            >
                              <div
                                className={cn(
                                  'max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm',
                                  isPatient
                                    ? 'rounded-br-md bg-gradient-to-r from-sky-600 to-teal-500 text-white'
                                    : 'rounded-bl-md border border-border bg-surface-muted/60 text-foreground',
                                )}
                              >
                                {msg.text}
                              </div>
                              <span className="mt-1 px-1 text-[10px] text-muted-foreground">
                                {isPatient ? 'You' : 'Dentist'} ·{' '}
                                {formatRelativeTime(msg.createdAt)}
                              </span>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Quick question chips + composer */}
                    <div className="space-y-3 border-t border-border/80 bg-surface-muted/20 p-4">
                      <div className="flex flex-wrap gap-1.5">
                        {QUICK_QUESTIONS.map((q) => (
                          <button
                            key={q}
                            type="button"
                            disabled={sendingMessage || !selectedThread.magicToken}
                            onClick={() => handleSendMessage(q)}
                            className="rounded-full border border-sky-200/80 bg-sky-50 px-3 py-1 text-[11px] font-medium text-sky-700 transition-colors hover:bg-sky-100 disabled:opacity-50 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-300 dark:hover:bg-sky-900/60"
                          >
                            {q}
                          </button>
                        ))}
                      </div>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleSendMessage();
                        }}
                        className="flex items-center gap-2"
                      >
                        <Input
                          value={draftMessage}
                          onChange={(e) => setDraftMessage(e.target.value)}
                          placeholder="Write a message to your dentist…"
                          className="h-11 flex-1 rounded-xl"
                          disabled={sendingMessage || !selectedThread.magicToken}
                        />
                        <Button
                          type="submit"
                          variant="teal"
                          loading={sendingMessage}
                          disabled={!draftMessage.trim() || !selectedThread.magicToken}
                          className="h-11 shrink-0 rounded-xl px-4"
                        >
                          <Send className="h-4 w-4" />
                          <span className="hidden sm:inline">Send</span>
                        </Button>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}

        {/* VIEW 5: FAQ & SAFETY */}
        {activeView === 'faq' && (
          <motion.div
            key="faq"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Aftercare Guide &amp; Safety
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Helpful answers for a smooth recovery and clear warning signs to watch for.
              </p>
            </div>

            {/* Warm Safety Warning Card */}
            <section className="rounded-3xl border border-rose-200 bg-rose-50/80 p-5 shadow-sm dark:border-rose-900/70 dark:bg-rose-950/40 sm:p-6">
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-base font-bold text-rose-900 dark:text-rose-200">
                    When to Call the Clinic Immediately
                  </h2>
                  <p className="text-xs leading-relaxed text-rose-800/90 dark:text-rose-300/90">
                    Do not wait for your next online check-in if you experience any of the following symptoms:
                  </p>
                  <ul className="grid gap-1.5 text-xs font-semibold text-rose-900 dark:text-rose-200 sm:grid-cols-2">
                    <li className="flex items-center gap-2">
                      <PhoneCall className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                      High fever or chills
                    </li>
                    <li className="flex items-center gap-2">
                      <PhoneCall className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                      Spreading facial swelling
                    </li>
                    <li className="flex items-center gap-2">
                      <PhoneCall className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                      Uncontrolled bleeding
                    </li>
                    <li className="flex items-center gap-2">
                      <PhoneCall className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                      Severe worsening pain
                    </li>
                  </ul>
                </div>
              </div>
            </section>

            {/* Interactive FAQ Accordion */}
            <section className="space-y-3">
              {FAQ_ITEMS.map((item) => {
                const isOpen = openFaqId === item.id;
                return (
                  <div
                    key={item.id}
                    className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? '' : item.id)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-surface-muted/30"
                    >
                      <div>
                        <p className="text-sm font-bold text-foreground">{item.title}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{item.summary}</p>
                      </div>
                      <ChevronDown
                        className={cn(
                          'h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200',
                          isOpen && 'rotate-180 text-teal-600 dark:text-teal-400',
                        )}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.18 }}
                          className="overflow-hidden"
                        >
                          <div className="border-t border-border/70 px-5 py-4 text-sm leading-relaxed text-muted-foreground">
                            {item.content}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </section>
          </motion.div>
        )}
      </AnimatePresence>
    </PatientShell>
  );
}
