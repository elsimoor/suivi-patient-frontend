'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Eye,
  EyeOff,
  HeartPulse,
  Loader2,
  Lock,
  LogOut,
  MessageSquare,
  ShieldCheck,
  Smartphone,
  Stethoscope,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { StatusBadge } from '@/components/StatusBadge';
import {
  clearPatientSession,
  getMyPortalFollowUps,
  getPatientSessionToken,
  getPatientSessionUsername,
  patientLogin,
} from '@/lib/api';
import { getAngleLabel, type PortalFollowUp } from '@/lib/types';
import { cn, formatDate } from '@/lib/utils';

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
      const userHint = sp.get('username');
      if (userHint) setUsername(userHint);
    }

    async function restoreSession() {
      const token = getPatientSessionToken();
      if (!token) {
        if (active) setCheckingSession(false);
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
      } finally {
        if (active) setCheckingSession(false);
      }
    }
    restoreSession();
    return () => {
      active = false;
    };
  }, [router]);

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
      toast.success('Signed in to your patient portal');
      if (nextPath) {
        router.replace(nextPath);
        return;
      }
      if (res.followUps?.length === 1 && res.followUps[0].magicToken) {
        router.replace(`/portal/${res.followUps[0].magicToken}`);
        return;
      }
      setSessionUser(res.username || username.trim());
      setFollowUps(res.followUps || []);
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
    toast.success('Signed out');
  };

  if (checkingSession) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 py-12 text-center">
        <Loader2 className="h-7 w-7 animate-spin text-teal-600 dark:text-teal-400" />
        <p className="mt-3 text-sm text-muted-foreground">Loading your patient portal…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50/60 via-background to-teal-50/40 px-4 py-8 dark:from-slate-950 dark:via-background dark:to-slate-950">
      <div className="mx-auto max-w-md">
        {/* Minimal calming header */}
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

          {sessionUser ? (
            <Button type="button" variant="ghost" size="sm" onClick={handleSignOut}>
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-teal-200/80 bg-teal-50 px-2.5 py-1 text-[11px] font-medium text-teal-700 dark:border-teal-800/70 dark:bg-teal-950/60 dark:text-teal-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Private
            </span>
          )}
        </header>

        {!sessionUser ? (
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
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-5"
          >
            <div className="rounded-3xl border border-border bg-surface p-5 shadow-card">
              <p className="text-xs font-medium uppercase tracking-wider text-teal-700 dark:text-teal-300">
                Signed in as
              </p>
              <h1 className="mt-0.5 text-xl font-bold text-foreground">{sessionUser}</h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Select a follow-up below to submit photos, check off daily care tasks, or message your dentist.
              </p>
            </div>

            {/* Recovery Summary Strip */}
            {followUps.length > 0 && (() => {
              const activeCount = followUps.filter((f) => f.status !== 'completed').length;
              const completedCount = followUps.filter((f) => f.status === 'completed').length;
              const totalTasksDone = followUps.reduce(
                (sum, f) => sum + (f.careChecklist || []).filter((c) => c.completed).length,
                0,
              );
              return (
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-2xl border border-sky-200/80 bg-sky-50/70 p-3 text-center dark:border-sky-800/70 dark:bg-sky-950/40">
                    <p className="text-lg font-bold text-sky-700 dark:text-sky-300">
                      {activeCount}
                    </p>
                    <p className="mt-0.5 text-[10px] font-semibold leading-tight text-sky-900/80 dark:text-sky-200/80">
                      Active Check-Ins
                    </p>
                  </div>
                  <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-3 text-center dark:border-emerald-800/70 dark:bg-emerald-950/40">
                    <p className="inline-flex items-center justify-center gap-1 text-lg font-bold text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" />
                      {completedCount}
                    </p>
                    <p className="mt-0.5 text-[10px] font-semibold leading-tight text-emerald-900/80 dark:text-emerald-200/80">
                      Completed
                    </p>
                  </div>
                  <div className="rounded-2xl border border-teal-200/80 bg-teal-50/70 p-3 text-center dark:border-teal-800/70 dark:bg-teal-950/40">
                    <p className="text-lg font-bold text-teal-700 dark:text-teal-300">
                      {totalTasksDone}
                    </p>
                    <p className="mt-0.5 text-[10px] font-semibold leading-tight text-teal-900/80 dark:text-teal-200/80">
                      Checklist Tasks Done
                    </p>
                  </div>
                </div>
              );
            })()}

            {followUps.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-border bg-surface/70 px-6 py-12 text-center">
                <p className="text-sm font-semibold text-foreground">No follow-ups found</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  When your dentist assigns a new remote check-in, it will appear right here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {followUps.map((fu) => {
                  const checklist = fu.careChecklist || [];
                  const doneCount = checklist.filter((c) => c.completed).length;
                  const pct = checklist.length > 0 ? Math.round((doneCount / checklist.length) * 100) : 0;
                  const tokenHref = fu.magicToken ? `/portal/${fu.magicToken}` : '#';
                  const msgCount = fu.messages?.length || 0;

                  return (
                    <div
                      key={fu._id}
                      className="rounded-2xl border border-border bg-surface p-4 shadow-card transition-all hover:border-sky-300 dark:hover:border-sky-700"
                    >
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="truncate text-base font-semibold text-foreground">
                            {fu.patientName}
                          </h2>
                          {fu.dueDate && (
                            <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground">
                              <Calendar className="h-3 w-3" />
                              Due {formatDate(fu.dueDate)}
                            </p>
                          )}
                        </div>
                        <StatusBadge status={fu.status} />
                      </div>

                      {fu.requestedAngles && fu.requestedAngles.length > 0 && (
                        <div className="mb-3 flex flex-wrap gap-1.5">
                          {fu.requestedAngles.slice(0, 3).map((angle) => (
                            <span
                              key={angle}
                              className="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                            >
                              {getAngleLabel(angle)}
                            </span>
                          ))}
                          {fu.requestedAngles.length > 3 && (
                            <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                              +{fu.requestedAngles.length - 3}
                            </span>
                          )}
                        </div>
                      )}

                      {checklist.length > 0 && (
                        <div className="mb-3">
                          <div className="mb-1 flex items-center justify-between text-[11px] text-muted-foreground">
                            <span className="inline-flex items-center gap-1 font-medium">
                              <CheckSquare className="h-3 w-3 text-teal-600 dark:text-teal-400" />
                              Care Checklist
                            </span>
                            <span className="font-semibold text-foreground">
                              {doneCount}/{checklist.length} ({pct}%)
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                            <div
                              className="h-full rounded-full bg-teal-500 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between border-t border-border/70 pt-3">
                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                          <MessageSquare className="h-3.5 w-3.5" />
                          {msgCount} {msgCount === 1 ? 'message' : 'messages'}
                        </span>

                        <Link
                          href={tokenHref}
                          className={cn(
                            'inline-flex h-8 items-center gap-1.5 rounded-xl bg-sky-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950',
                            !fu.magicToken && 'pointer-events-none opacity-50',
                          )}
                        >
                          Open Follow-Up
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
      </div>
    </div>
  );
}
