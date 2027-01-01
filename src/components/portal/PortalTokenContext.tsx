'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  HeartPulse,
  KeyRound,
  Loader2,
  Lock,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  clearPatientSession,
  getPatientSessionToken,
  getPatientSessionUsername,
  getPortalFollowUp,
  patientLogin,
  sendPatientMessage,
  togglePatientChecklistItem,
} from '@/lib/api';
import {
  PORTAL_LANG_STORAGE_KEY,
  getPortalTranslations,
  type PortalLang,
  type PortalTranslations,
} from '@/components/portal/portalI18n';
import type {
  ChecklistItem,
  DentistFeedback,
  FollowUpMessage,
  FollowUpStatus,
  FollowUpSubmission,
  PortalFollowUp,
} from '@/lib/types';

export interface AuthGateInfo {
  usernameHint?: string;
  patientName: string;
  status: FollowUpStatus;
}

export interface SubmittedSummary {
  photoCount: number;
  hasVideo: boolean;
  painLevel: number | null;
  note: string;
}

interface PortalTokenContextValue {
  token: string;
  portal: PortalFollowUp | null;
  setPortal: React.Dispatch<React.SetStateAction<PortalFollowUp | null>>;
  lang: PortalLang;
  setLang: (next: PortalLang) => void;
  dir: 'ltr' | 'rtl';
  t: PortalTranslations;
  loading: boolean;
  error: string | null;
  authGate: AuthGateInfo | null;
  hasSession: boolean;
  sessionUsername: string | null;
  messages: FollowUpMessage[];
  setMessages: (next: FollowUpMessage[]) => void;
  checklist: ChecklistItem[];
  setChecklist: (next: ChecklistItem[]) => void;
  completedChecklistCount: number;
  checklistPct: number;
  pastSubmissions: FollowUpSubmission[];
  latestFeedback: DentistFeedback | null;
  togglingItemId: string | null;
  sendingMsg: boolean;
  submittedSummary: SubmittedSummary | null;
  setSubmittedSummary: React.Dispatch<React.SetStateAction<SubmittedSummary | null>>;
  gateUsername: string;
  setGateUsername: React.Dispatch<React.SetStateAction<string>>;
  gatePassword: string;
  setGatePassword: React.Dispatch<React.SetStateAction<string>>;
  gateShowPass: boolean;
  setGateShowPass: React.Dispatch<React.SetStateAction<boolean>>;
  gateSubmitting: boolean;
  gateError: string | null;
  refreshPortal: () => Promise<void>;
  handleToggleChecklist: (item: ChecklistItem) => Promise<void>;
  handleSendMessage: (text: string) => Promise<boolean>;
  handleSignOut: () => void;
  handleGateLogin: (e: React.FormEvent) => Promise<void>;
}

const PortalTokenContext = createContext<PortalTokenContextValue | null>(null);

export function usePortalToken(): PortalTokenContextValue {
  const ctx = useContext(PortalTokenContext);
  if (!ctx) {
    throw new Error('usePortalToken must be used inside PortalTokenProvider');
  }
  return ctx;
}

interface PortalTokenProviderProps {
  token: string;
  children: React.ReactNode;
}

export function PortalTokenProvider({ token, children }: PortalTokenProviderProps) {
  const router = useRouter();

  const [portal, setPortal] = useState<PortalFollowUp | null>(null);
  const [lang, setLangState] = useState<PortalLang>('en');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PORTAL_LANG_STORAGE_KEY);
      if (saved === 'fr' || saved === 'ar' || saved === 'en') {
        setLangState(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const setLang = useCallback((next: PortalLang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(PORTAL_LANG_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const dir: 'ltr' | 'rtl' = lang === 'ar' ? 'rtl' : 'ltr';
  const t = useMemo(() => getPortalTranslations(lang), [lang]);

  // Auth gate state
  const [authGate, setAuthGate] = useState<AuthGateInfo | null>(null);
  const [gateUsername, setGateUsername] = useState('');
  const [gatePassword, setGatePassword] = useState('');
  const [gateShowPass, setGateShowPass] = useState(false);
  const [gateSubmitting, setGateSubmitting] = useState(false);
  const [gateError, setGateError] = useState<string | null>(null);
  const [hasSession, setHasSession] = useState(false);
  const [sessionUsername, setSessionUsername] = useState<string | null>(null);

  // Shared interactive states
  const [togglingItemId, setTogglingItemId] = useState<string | null>(null);
  const [sendingMsg, setSendingMsg] = useState(false);
  const [submittedSummary, setSubmittedSummary] = useState<SubmittedSummary | null>(null);

  const refreshPortal = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      const sessionToken = getPatientSessionToken();
      setHasSession(Boolean(sessionToken));
      setSessionUsername(getPatientSessionUsername());

      const data = await getPortalFollowUp(token);
      if (data.requiresAuth) {
        const qs = new URLSearchParams({ next: `/portal/${token}` });
        if (data.usernameHint) qs.set('username', data.usernameHint);
        router.replace(`/portal/login?${qs.toString()}`);
        return;
      }

      setAuthGate(null);
      setPortal(data.followUp);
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
    refreshPortal();
  }, [refreshPortal]);

  const handleGateLogin = useCallback(
    async (e: React.FormEvent) => {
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
        await refreshPortal();
      } catch (err) {
        setGateError(
          err instanceof Error ? err.message : 'Invalid credentials. Please try again.',
        );
      } finally {
        setGateSubmitting(false);
      }
    },
    [gateUsername, gatePassword, refreshPortal],
  );

  const handleSignOut = useCallback(() => {
    clearPatientSession();
    setHasSession(false);
    setSessionUsername(null);
    toast.success('Signed out');
    refreshPortal();
  }, [refreshPortal]);

  const setMessages = useCallback((next: FollowUpMessage[]) => {
    setPortal((prev) => (prev ? { ...prev, messages: next } : prev));
  }, []);

  const setChecklist = useCallback((next: ChecklistItem[]) => {
    setPortal((prev) => (prev ? { ...prev, careChecklist: next } : prev));
  }, []);

  const handleToggleChecklist = useCallback(
    async (item: ChecklistItem) => {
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
    },
    [token, portal],
  );

  const handleSendMessage = useCallback(
    async (text: string): Promise<boolean> => {
      const trimmed = text.trim();
      if (!token || !trimmed) return false;
      try {
        setSendingMsg(true);
        const res = await sendPatientMessage(token, trimmed);
        setPortal((prev) => (prev ? { ...prev, messages: res.messages } : prev));
        toast.success('Message sent');
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Could not send message');
        return false;
      } finally {
        setSendingMsg(false);
      }
    },
    [token],
  );

  const checklist: ChecklistItem[] = useMemo(() => portal?.careChecklist || [], [portal]);
  const completedChecklistCount = useMemo(
    () => checklist.filter((c) => c.completed).length,
    [checklist],
  );
  const checklistPct = useMemo(
    () => (checklist.length > 0 ? Math.round((completedChecklistCount / checklist.length) * 100) : 0),
    [checklist.length, completedChecklistCount],
  );

  const messages: FollowUpMessage[] = useMemo(() => portal?.messages || [], [portal]);

  const pastSubmissions: FollowUpSubmission[] = useMemo(
    () =>
      [...(portal?.submissions || [])].sort(
        (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
      ),
    [portal],
  );

  const latestFeedback: DentistFeedback | null = useMemo(
    () =>
      portal?.dentistFeedback && portal.dentistFeedback.length > 0
        ? portal.dentistFeedback[portal.dentistFeedback.length - 1]
        : null,
    [portal],
  );

  const value = useMemo<PortalTokenContextValue>(
    () => ({
      token,
      portal,
      setPortal,
      lang,
      setLang,
      dir,
      t,
      loading,
      error,
      authGate,
      hasSession,
      sessionUsername,
      messages,
      setMessages,
      checklist,
      setChecklist,
      completedChecklistCount,
      checklistPct,
      pastSubmissions,
      latestFeedback,
      togglingItemId,
      sendingMsg,
      submittedSummary,
      setSubmittedSummary,
      gateUsername,
      setGateUsername,
      gatePassword,
      setGatePassword,
      gateShowPass,
      setGateShowPass,
      gateSubmitting,
      gateError,
      refreshPortal,
      handleToggleChecklist,
      handleSendMessage,
      handleSignOut,
      handleGateLogin,
    }),
    [
      token,
      portal,
      lang,
      setLang,
      dir,
      t,
      loading,
      error,
      authGate,
      hasSession,
      sessionUsername,
      messages,
      setMessages,
      checklist,
      setChecklist,
      completedChecklistCount,
      checklistPct,
      pastSubmissions,
      latestFeedback,
      togglingItemId,
      sendingMsg,
      submittedSummary,
      gateUsername,
      gatePassword,
      gateShowPass,
      gateSubmitting,
      gateError,
      refreshPortal,
      handleToggleChecklist,
      handleSendMessage,
      handleSignOut,
      handleGateLogin,
    ],
  );

  if (loading) {
    return (
      <div
        dir={dir}
        className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-6 py-12 text-center"
      >
        <Loader2 className="h-8 w-8 animate-spin text-teal-600 dark:text-teal-400" />
        <p className="mt-3 text-sm font-medium text-muted-foreground">{t.common.loading}</p>
      </div>
    );
  }

  if (authGate) {
    return (
      <div
        dir={dir}
        className="min-h-screen bg-gradient-to-b from-sky-50/60 via-background to-teal-50/40 px-4 py-10 dark:from-slate-950 dark:via-background dark:to-slate-950"
      >
        <div className="mx-auto max-w-md">
          <div className="mb-8 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950">
                <HeartPulse className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <div className="leading-tight">
                <p className="text-sm font-semibold text-foreground">{t.common.dentalFollowUp}</p>
                <p className="text-[11px] text-muted-foreground">{t.common.protectedAccess}</p>
              </div>
            </div>
            <Link
              href="/portal/login"
              className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-300"
            >
              {t.common.allFollowUps}
            </Link>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-7"
          >
            <div className="mb-5 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-surface-muted text-teal-700 dark:text-teal-400">
                <Lock className="h-6 w-6" strokeWidth={1.75} />
              </div>
              <h1 className="text-xl font-semibold tracking-tight text-foreground">
                {t.common.hiPrefix}, {authGate.patientName.split(' ')[0]}
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground">{t.common.signInPrompt}</p>
            </div>

            {gateError && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300">
                {gateError}
              </div>
            )}

            <form onSubmit={handleGateLogin} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">
                  {t.common.username}
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={gateUsername}
                    onChange={(e) => setGateUsername(e.target.value)}
                    placeholder={t.common.usernamePlaceholder}
                    className="h-11 pl-10"
                    autoComplete="username"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">
                  {t.common.password}
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type={gateShowPass ? 'text' : 'password'}
                    value={gatePassword}
                    onChange={(e) => setGatePassword(e.target.value)}
                    placeholder={t.common.passwordPlaceholder}
                    className="h-11 pl-10 pr-10"
                    autoComplete="current-password"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setGateShowPass((p) => !p)}
                    aria-label={gateShowPass ? t.common.hidePassword : t.common.showPassword}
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
                className="h-12 w-full rounded-xl text-sm font-semibold"
              >
                {t.common.unlockFollowUp}
              </Button>
            </form>
          </motion.div>
        </div>
      </div>
    );
  }

  if (error || !portal) {
    return (
      <div
        dir={dir}
        className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-6 py-12 text-center"
      >
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
          <AlertTriangle className="h-7 w-7" strokeWidth={1.75} />
        </div>
        <h1 className="text-xl font-semibold text-foreground">{t.common.linkUnavailable}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {error || t.common.linkInvalidFallback}
        </p>
      </div>
    );
  }

  return <PortalTokenContext.Provider value={value}>{children}</PortalTokenContext.Provider>;
}
