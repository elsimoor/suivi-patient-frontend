'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  Cloud,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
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
      toast.success('Signed in to Clinic Dashboard');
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
        <Loader2 className="h-7 w-7 animate-spin text-sky-600 dark:text-sky-400" />
        <p className="mt-3 text-sm text-muted-foreground">Checking clinic session…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50/70 via-background to-teal-50/40 px-4 py-10 dark:from-slate-950 dark:via-background dark:to-slate-950">
      <div className="mx-auto max-w-md">
        <div className="mb-8 flex items-center justify-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-600 to-teal-500 text-white shadow-soft">
            <Cloud className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <p className="text-lg font-bold tracking-tight text-foreground">Suivi Patient</p>
            <p className="text-xs text-muted-foreground">Dentist Cloud Console</p>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-border bg-surface p-7 shadow-card"
        >
          <div className="mb-6 text-center">
            <span className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
              <ShieldCheck className="h-6 w-6" />
            </span>
            <h1 className="text-xl font-bold text-foreground">Dentist Sign In</h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Sign in to manage patient follow-ups, review photos, and send messages.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="dentist-email" className="text-xs font-semibold text-foreground">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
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
              <label htmlFor="dentist-password" className="text-xs font-semibold text-foreground">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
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
              Sign In to Dashboard
            </Button>
          </form>

          <div className="mt-5 border-t border-border/70 pt-4 text-center">
            <Link
              href="/portal/login"
              className="text-xs font-medium text-teal-600 hover:underline dark:text-teal-400"
            >
              Are you a patient? Open Patient Portal →
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
