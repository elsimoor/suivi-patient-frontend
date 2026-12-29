'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  Eye,
  EyeOff,
  HeartPulse,
  Loader2,
  Lock,
  ShieldCheck,
  Smartphone,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  clearPatientSession,
  getMyPortalFollowUps,
  getPatientSessionToken,
  patientLogin,
} from '@/lib/api';

export default function PatientLoginPage() {
  const router = useRouter();
  const [nextPath, setNextPath] = useState<string | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

    async function checkExistingSession() {
      const token = getPatientSessionToken();
      if (!token) {
        if (active) setCheckingSession(false);
        return;
      }
      try {
        await getMyPortalFollowUps();
        if (active) {
          router.replace(targetNext || '/portal/dashboard');
        }
      } catch {
        clearPatientSession();
        if (active) setCheckingSession(false);
      }
    }

    void checkExistingSession();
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

      toast.success('Signed in to your recovery dashboard');
      router.replace(nextPath || '/portal/dashboard');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Invalid credentials. Please check your username and password.'
      );
    } finally {
      setSubmitting(false);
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

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50/70 via-background to-teal-50/50 px-4 py-10 dark:from-slate-950 dark:via-background dark:to-slate-950">
      <div className="mx-auto max-w-md">
        {/* Calming Header */}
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

          <span className="inline-flex items-center gap-1 rounded-full border border-teal-200/80 bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-700 dark:border-teal-800/70 dark:bg-teal-950/60 dark:text-teal-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Private
          </span>
        </header>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-border bg-surface p-7 shadow-card"
        >
          <div className="mb-6 text-center">
            <span className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
              <Lock className="h-5 w-5" />
            </span>
            <h1 className="text-xl font-bold text-foreground">Welcome Back</h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Sign in with the credentials provided by your dental clinic to open your recovery dashboard.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="patient-username" className="text-xs font-semibold text-foreground">
                Username, Email, or Phone
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="patient-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username or email"
                  className="pl-9"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="patient-password" className="text-xs font-semibold text-foreground">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="patient-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="pl-9 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full" loading={submitting}>
              Sign In to My Dashboard
            </Button>
          </form>

          {/* Trust Badges */}
          <div className="mt-6 grid grid-cols-3 gap-2 border-t border-border/70 pt-4 text-center">
            <div className="rounded-xl bg-surface-muted/60 px-2 py-2">
              <ShieldCheck className="mx-auto mb-1 h-4 w-4 text-teal-600 dark:text-teal-400" />
              <p className="text-[10px] font-semibold text-foreground">Encrypted</p>
            </div>
            <div className="rounded-xl bg-surface-muted/60 px-2 py-2">
              <HeartPulse className="mx-auto mb-1 h-4 w-4 text-sky-600 dark:text-sky-400" />
              <p className="text-[10px] font-semibold text-foreground">Direct Care</p>
            </div>
            <div className="rounded-xl bg-surface-muted/60 px-2 py-2">
              <Smartphone className="mx-auto mb-1 h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <p className="text-[10px] font-semibold text-foreground">No App Needed</p>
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
