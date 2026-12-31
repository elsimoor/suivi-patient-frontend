'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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

      toast.success('Signed in');
      router.replace(nextPath || '/portal/dashboard');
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

  if (checkingSession) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 py-12 text-center">
        <Loader2 className="h-6 w-6 animate-spin text-teal-700 dark:text-teal-400" strokeWidth={1.75} />
        <p className="mt-3 text-sm text-muted-foreground">Loading your portal…</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
        {/* Header */}
        <header className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950">
              <HeartPulse className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-foreground">Dental Follow-Up</p>
              <p className="text-[11px] text-muted-foreground">Patient Portal</p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" strokeWidth={1.75} />
            Private
          </span>
        </header>

        <div className="rounded-xl border border-border bg-surface p-6">
          <div className="mb-6">
            <h1 className="text-lg font-semibold text-foreground">Patient Sign In</h1>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Enter the login details from your dentist to send photos or check your care plan.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="patient-username" className="text-xs font-medium text-foreground">
                Username, Email, or Phone
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.75} />
                <Input
                  id="patient-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username or phone"
                  className="pl-9"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="patient-password" className="text-xs font-medium text-foreground">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.75} />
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
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                {error}
              </div>
            )}

            <Button type="submit" variant="teal" className="w-full" loading={submitting}>
              Sign In
            </Button>
          </form>

          {/* Calm Trust Indicators */}
          <div className="mt-6 flex items-center justify-between border-t border-border pt-4 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" strokeWidth={1.75} />
              Encrypted
            </span>
            <span className="inline-flex items-center gap-1">
              <HeartPulse className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" strokeWidth={1.75} />
              Direct to Clinic
            </span>
            <span className="inline-flex items-center gap-1">
              <Smartphone className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" strokeWidth={1.75} />
              No App Needed
            </span>
          </div>

          <div className="mt-4 border-t border-border pt-4 text-center">
            <Link
              href="/login"
              className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
            >
              Dentist? Sign in to Clinic Console →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
