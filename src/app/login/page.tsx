'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  clearDentistSession,
  dentistLogin,
  getDentistMe,
  getDentistSessionToken,
} from '@/lib/api';

export default function DentistLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function checkExisting() {
      const token = getDentistSessionToken();
      if (!token) {
        if (active) setChecking(false);
        return;
      }
      try {
        await getDentistMe();
        if (active) router.replace('/dashboard');
      } catch {
        clearDentistSession();
        if (active) setChecking(false);
      }
    }
    void checkExisting();
    return () => {
      active = false;
    };
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter your dentist email and password.');
      return;
    }

    try {
      setSubmitting(true);
      await dentistLogin(email.trim(), password);
      toast.success('Signed in');
      router.replace('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  if (checking) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
        <Loader2 className="h-6 w-6 animate-spin text-teal-700 dark:text-teal-400" strokeWidth={1.75} />
        <p className="mt-3 text-sm text-muted-foreground">Checking session…</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center justify-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950">
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 5.5c-1.8-1.6-4.5-1.4-5.7.6-1 1.7-.7 4.2-.2 6.2.4 1.7.7 3.6 1.1 5.4.3 1.2 1.8 1.3 2.3.2l1.2-2.7c.5-1.1 2.1-1.1 2.6 0l1.2 2.7c.5 1.1 2 1 2.3-.2.4-1.8.7-3.7 1.1-5.4.5-2 .8-4.5-.2-6.2-1.2-2-3.9-2.2-5.7-.6Z" />
            </svg>
          </div>
          <div className="leading-tight">
            <p className="text-base font-semibold tracking-tight text-foreground">Suivi Patient</p>
            <p className="text-xs text-muted-foreground">Clinic Console</p>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface p-6">
          <div className="mb-6">
            <h1 className="text-lg font-semibold text-foreground">Dentist Sign In</h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Enter your clinic credentials to review patient follow-ups.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="dentist-email" className="text-xs font-medium text-foreground">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.75} />
                <Input
                  id="dentist-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="dentist@monirdental.com"
                  className="pl-9"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="dentist-password" className="text-xs font-medium text-foreground">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.75} />
                <Input
                  id="dentist-password"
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

          <div className="mt-5 border-t border-border pt-4 text-center">
            <Link
              href="/portal/login"
              className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
            >
              Patient? Open Patient Portal →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
