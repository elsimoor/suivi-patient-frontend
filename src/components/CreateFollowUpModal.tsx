'use client';

import React, { useEffect, useState } from 'react';
import { z } from 'zod';
import { toast } from 'sonner';
import {
  CalendarClock,
  Check,
  CheckSquare,
  Copy,
  ExternalLink,
  KeyRound,
  MessageCircle,
  Plus,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { createFollowUp } from '@/lib/api';
import {
  ALL_DENTAL_ANGLES,
  ANGLE_META,
  CARE_CHECKLIST_PRESETS,
  type DentalAngle,
  type FollowUp,
} from '@/lib/types';
import { buildMagicPortalUrl, buildWhatsAppUrl, cn } from '@/lib/utils';

const schema = z.object({
  patientName: z.string().trim().min(2, 'Please enter the patient name (min 2 characters).'),
  patientPhone: z.string().trim().optional(),
  patientEmail: z
    .string()
    .trim()
    .email('Please enter a valid email address.')
    .optional()
    .or(z.literal('')),
  instructions: z.string().trim().optional(),
  dueDate: z.string().optional(),
  requestedAngles: z
    .array(z.enum(['frontal', 'left_lateral', 'right_lateral', 'upper_occlusal', 'lower_occlusal', 'extraoral']))
    .min(1, 'Select at least one photo angle.'),
  requireVideo: z.boolean(),
  painScaleRequired: z.boolean(),
});

export const DEFAULT_INSTRUCTIONS_STORAGE_KEY = 'suivi_default_instructions';
export const DEFAULT_CHECKLIST_STORAGE_KEY = 'suivi_default_checklist';

const FALLBACK_INSTRUCTIONS =
  'Please take clear, well-lit photos of the requested angles so we can check your healing progress.';

function readDefaultInstructions(): string {
  if (typeof window === 'undefined') return FALLBACK_INSTRUCTIONS;
  try {
    const saved = window.localStorage.getItem(DEFAULT_INSTRUCTIONS_STORAGE_KEY);
    return saved && saved.trim() ? saved : FALLBACK_INSTRUCTIONS;
  } catch {
    return FALLBACK_INSTRUCTIONS;
  }
}

function readDefaultChecklist(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DEFAULT_CHECKLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0) : [];
  } catch {
    return [];
  }
}

export interface InitialFollowUpPatient {
  patientName?: string;
  patientPhone?: string;
  patientEmail?: string;
  localPatientId?: string;
}

interface CreateFollowUpModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (followUp: FollowUp) => void;
  initialPatient?: InitialFollowUpPatient | null;
}

function generatePassword(length = 8): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let result = '';
  for (let i = 0; i < length; i += 1) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function CreateFollowUpModal({
  open,
  onClose,
  onCreated,
  initialPatient,
}: CreateFollowUpModalProps) {
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientEmail, setPatientEmail] = useState('');
  const [instructions, setInstructions] = useState(FALLBACK_INSTRUCTIONS);
  const [dueDate, setDueDate] = useState('');
  const [recurrenceIntervalDays, setRecurrenceIntervalDays] = useState<number>(0);
  const [totalRounds, setTotalRounds] = useState<number>(3);
  const [requestedAngles, setRequestedAngles] = useState<DentalAngle[]>(['frontal', 'lower_occlusal']);
  const [requireVideo, setRequireVideo] = useState(false);
  const [painScaleRequired, setPainScaleRequired] = useState(true);

  // Optional patient login credentials
  const [enableLogin, setEnableLogin] = useState(false);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Care checklist presets
  const [checklistItems, setChecklistItems] = useState<string[]>([]);
  const [customChecklistTask, setCustomChecklistTask] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [createdFollowUp, setCreatedFollowUp] = useState<FollowUp | null>(null);
  const [createdCredentials, setCreatedCredentials] = useState<{
    username: string;
    password: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedCreds, setCopiedCreds] = useState(false);

  useEffect(() => {
    if (!open) return;
    setInstructions(readDefaultInstructions());
    setChecklistItems(readDefaultChecklist());
    if (initialPatient) {
      setPatientName(initialPatient.patientName || '');
      setPatientPhone(initialPatient.patientPhone || '');
      setPatientEmail(initialPatient.patientEmail || '');
    }
  }, [open, initialPatient]);

  const resetForm = () => {
    setPatientName('');
    setPatientPhone('');
    setPatientEmail('');
    setInstructions(readDefaultInstructions());
    setDueDate('');
    setRecurrenceIntervalDays(0);
    setTotalRounds(3);
    setRequestedAngles(['frontal', 'lower_occlusal']);
    setRequireVideo(false);
    setPainScaleRequired(true);
    setEnableLogin(false);
    setLoginUsername('');
    setLoginPassword('');
    setChecklistItems(readDefaultChecklist());
    setCustomChecklistTask('');
    setErrors({});
    setCreatedFollowUp(null);
    setCreatedCredentials(null);
    setCopied(false);
    setCopiedCreds(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const toggleAngle = (angle: DentalAngle) => {
    setRequestedAngles((prev) =>
      prev.includes(angle) ? prev.filter((a) => a !== angle) : [...prev, angle],
    );
  };

  const toggleChecklistPreset = (label: string) => {
    setChecklistItems((prev) =>
      prev.includes(label) ? prev.filter((i) => i !== label) : [...prev, label],
    );
  };

  const handleAddCustomTask = () => {
    const trimmed = customChecklistTask.trim();
    if (!trimmed) return;
    if (!checklistItems.includes(trimmed)) {
      setChecklistItems((prev) => [...prev, trimmed]);
    }
    setCustomChecklistTask('');
  };

  const handleAutoGenerateCreds = () => {
    const baseUser =
      loginUsername.trim() ||
      patientEmail.trim() ||
      patientPhone.trim() ||
      patientName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '.')
        .replace(/^\.+|\.+$/g, '') ||
      `patient${Math.floor(100 + Math.random() * 900)}`;
    setLoginUsername(baseUser);
    setLoginPassword(generatePassword(8));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const parsed = schema.safeParse({
      patientName,
      patientPhone,
      patientEmail,
      instructions,
      dueDate: dueDate || undefined,
      requestedAngles,
      requireVideo,
      painScaleRequired,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] ? String(issue.path[0]) : 'form';
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    if (enableLogin && (!loginUsername.trim() || !loginPassword.trim())) {
      setErrors({
        patientAuth: 'Enter both a username and password, or click Auto-Generate.',
      });
      return;
    }

    try {
      setSubmitting(true);
      const authPayload =
        enableLogin && loginUsername.trim() && loginPassword.trim()
          ? {
              username: loginUsername.trim(),
              password: loginPassword.trim(),
              requireLogin: true,
            }
          : undefined;

      const created = await createFollowUp({
        localPatientId: initialPatient?.localPatientId || undefined,
        patientName: parsed.data.patientName,
        patientPhone: parsed.data.patientPhone || undefined,
        patientEmail: parsed.data.patientEmail || undefined,
        instructions: parsed.data.instructions || undefined,
        requestedAngles: parsed.data.requestedAngles,
        requireVideo: parsed.data.requireVideo,
        painScaleRequired: parsed.data.painScaleRequired,
        dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate).toISOString() : null,
        recurrenceIntervalDays: recurrenceIntervalDays > 0 ? recurrenceIntervalDays : null,
        totalRounds: recurrenceIntervalDays > 0 ? totalRounds : 1,
        patientAuth: authPayload,
        careChecklist: checklistItems.length > 0 ? checklistItems : undefined,
      });
      setCreatedFollowUp(created);
      if (authPayload) {
        setCreatedCredentials({
          username: authPayload.username,
          password: authPayload.password,
        });
      }
      onCreated(created);
      toast.success('Follow-up created and ready to share');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create follow-up';
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const generatedLink = createdFollowUp
    ? buildMagicPortalUrl(createdFollowUp.magicToken, createdFollowUp.magicLink)
    : '';

  const loginPortalUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/portal/login` : '/portal/login';

  const handleCopy = async () => {
    if (!generatedLink) return;
    try {
      await navigator.clipboard.writeText(generatedLink);
      setCopied(true);
      toast.success('Magic link copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy link');
    }
  };

  const handleCopyCredentials = async () => {
    if (!createdCredentials) return;
    const text = `Dental Follow-Up Login\nURL: ${loginPortalUrl}\nUsername: ${createdCredentials.username}\nPassword: ${createdCredentials.password}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCreds(true);
      toast.success('Login credentials copied');
      setTimeout(() => setCopiedCreds(false), 2000);
    } catch {
      toast.error('Could not copy credentials');
    }
  };

  const whatsAppShareUrl = (() => {
    if (!createdFollowUp) return '#';
    if (createdCredentials) {
      const digits = (createdFollowUp.patientPhone || '').replace(/[^\d+]/g, '').replace(/^\+/, '');
      const msg = `Hello ${createdFollowUp.patientName}, here is your dental follow-up portal:\nLink: ${generatedLink}\nLogin: ${loginPortalUrl}\nUsername: ${createdCredentials.username}\nPassword: ${createdCredentials.password}`;
      return digits
        ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`
        : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    }
    return buildWhatsAppUrl(createdFollowUp.patientPhone, createdFollowUp.patientName, generatedLink);
  })();

  return (
    <Modal
      open={open}
      onClose={handleClose}
      size="lg"
      title={createdFollowUp ? 'Follow-Up Ready to Share' : 'New Follow-Up Request'}
      description={
        createdFollowUp
          ? createdCredentials
            ? 'Send this link and login credentials to your patient.'
            : 'Send this private link to your patient — no account or app download required.'
          : 'Create a cloud remote follow-up with optional patient login and care checklist.'
      }
    >
      {createdFollowUp ? (
        <div className="space-y-5">
          <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4 dark:border-teal-800/60 dark:bg-teal-950/40">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-teal-900 dark:text-teal-200">
                  {createdFollowUp.patientName}
                </p>
                <p className="mt-0.5 text-xs text-teal-700 dark:text-teal-300/90">
                  {createdFollowUp.requestedAngles.length} angle
                  {createdFollowUp.requestedAngles.length === 1 ? '' : 's'} requested
                  {createdFollowUp.requireVideo ? ' · Short video enabled' : ''}
                  {createdFollowUp.painScaleRequired ? ' · Pain scale enabled' : ''}
                  {checklistItems.length > 0 ? ` · ${checklistItems.length} checklist tasks` : ''}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Patient Magic Link
            </label>
            <div className="flex items-center gap-2">
              <Input readOnly value={generatedLink} className="font-mono text-xs" />
              <Button type="button" variant={copied ? 'teal' : 'primary'} onClick={handleCopy}>
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
          </div>

          {createdCredentials && (
            <div className="space-y-3 rounded-2xl border border-sky-200 bg-sky-50/70 p-4 dark:border-sky-800/70 dark:bg-sky-950/40">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-800 dark:text-sky-300">
                  <KeyRound className="h-3.5 w-3.5" />
                  Patient Login Credentials
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant={copiedCreds ? 'teal' : 'outline'}
                  onClick={handleCopyCredentials}
                >
                  {copiedCreds ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedCreds ? 'Copied' : 'Copy All'}
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                <div className="rounded-xl border border-border bg-surface px-3 py-2">
                  <p className="text-[10px] font-medium uppercase text-muted-foreground">Username</p>
                  <p className="mt-0.5 font-mono font-semibold text-foreground">
                    {createdCredentials.username}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-surface px-3 py-2">
                  <p className="text-[10px] font-medium uppercase text-muted-foreground">Password</p>
                  <p className="mt-0.5 font-mono font-semibold text-foreground">
                    {createdCredentials.password}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-surface px-3 py-2 sm:col-span-2">
                  <p className="text-[10px] font-medium uppercase text-muted-foreground">Login URL</p>
                  <p className="mt-0.5 truncate font-mono text-sky-700 dark:text-sky-300">
                    {loginPortalUrl}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <a
              href={whatsAppShareUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
            >
              <MessageCircle className="h-4 w-4" />
              Send via WhatsApp
            </a>
            <a
              href={generatedLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted"
            >
              <ExternalLink className="h-4 w-4" />
              Preview Patient Portal
            </a>
          </div>

          <div className="flex justify-end border-t border-border pt-4">
            <Button type="button" variant="secondary" onClick={handleClose}>
              Done
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Smart Recurring Check-In Scheduler */}
          <div className="rounded-2xl border border-border bg-surface-muted/30 p-4">
            <div className="mb-2.5 flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              <span className="text-sm font-medium text-foreground">Check-In Schedule</span>
              <span className="text-xs font-normal text-muted-foreground">(recurring cadence)</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'One-time', days: 0 },
                { label: 'Every 3 days', days: 3 },
                { label: 'Every 7 days', days: 7 },
                { label: 'Every 14 days', days: 14 },
                { label: 'Every 30 days', days: 30 },
              ].map((opt) => {
                const active = recurrenceIntervalDays === opt.days;
                return (
                  <button
                    key={opt.days}
                    type="button"
                    onClick={() => setRecurrenceIntervalDays(opt.days)}
                    className={cn(
                      'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                      active
                        ? 'border-sky-500 bg-sky-50 text-sky-800 shadow-sm dark:border-sky-400 dark:bg-sky-950/60 dark:text-sky-200'
                        : 'border-border bg-surface text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {recurrenceIntervalDays > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <label className="text-xs font-medium text-muted-foreground">
                  Total Rounds:
                </label>
                <div className="inline-flex items-center gap-1">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setTotalRounds(n)}
                      className={cn(
                        'h-7 w-7 rounded-lg border text-xs font-semibold transition-colors',
                        totalRounds === n
                          ? 'border-teal-500 bg-teal-600 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950'
                          : 'border-border bg-surface text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-teal-700 dark:text-teal-300">
                  {totalRounds} check-in{totalRounds === 1 ? '' : 's'} · every {recurrenceIntervalDays} days
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-foreground">
                Patient Name <span className="text-rose-500">*</span>
              </label>
              <Input
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="e.g. Sarah Benali"
                autoFocus
              />
              {errors.patientName && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.patientName}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">
                Phone / WhatsApp
              </label>
              <Input
                value={patientPhone}
                onChange={(e) => setPatientPhone(e.target.value)}
                placeholder="+212 6 12 34 56 78"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">
                Email <span className="text-xs font-normal text-muted-foreground">(optional)</span>
              </label>
              <Input
                type="email"
                value={patientEmail}
                onChange={(e) => setPatientEmail(e.target.value)}
                placeholder="patient@example.com"
              />
              {errors.patientEmail && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.patientEmail}</p>
              )}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm font-medium text-foreground">
                Requested Photo Angles <span className="text-rose-500">*</span>
              </label>
              <span className="text-xs text-muted-foreground">
                {requestedAngles.length} selected
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {ALL_DENTAL_ANGLES.map((angle) => {
                const selected = requestedAngles.includes(angle);
                return (
                  <button
                    key={angle}
                    type="button"
                    onClick={() => toggleAngle(angle)}
                    className={cn(
                      'flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-all',
                      selected
                        ? 'border-sky-500 bg-sky-50 text-sky-800 shadow-sm dark:border-sky-400 dark:bg-sky-950/60 dark:text-sky-200'
                        : 'border-border bg-surface text-muted-foreground hover:bg-surface-muted hover:text-foreground',
                    )}
                  >
                    <span>{ANGLE_META[angle].label}</span>
                    {selected && <Check className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />}
                  </button>
                );
              })}
            </div>
            {errors.requestedAngles && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.requestedAngles}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">
              Instructions for Patient
            </label>
            <Textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              rows={3}
              placeholder="Explain what you'd like to check or lighting tips..."
            />
          </div>

          {/* Care Checklist Presets */}
          <div className="rounded-2xl border border-border bg-surface-muted/30 p-4">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
                <CheckSquare className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                Care Checklist
                <span className="text-xs font-normal text-muted-foreground">(optional)</span>
              </span>
              <span className="text-xs text-muted-foreground">{checklistItems.length} selected</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {CARE_CHECKLIST_PRESETS.map((preset) => {
                const active = checklistItems.includes(preset);
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => toggleChecklistPreset(preset)}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                      active
                        ? 'border-teal-500 bg-teal-50 text-teal-800 dark:border-teal-400 dark:bg-teal-950/60 dark:text-teal-200'
                        : 'border-border bg-surface text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {active && <Check className="h-3 w-3" />}
                    {preset}
                  </button>
                );
              })}
            </div>
            <div className="mt-2.5 flex gap-2">
              <Input
                value={customChecklistTask}
                onChange={(e) => setCustomChecklistTask(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomTask();
                  }
                }}
                placeholder="Add a custom recovery task..."
                className="h-9 text-xs"
              />
              <Button type="button" size="sm" variant="outline" onClick={handleAddCustomTask}>
                <Plus className="h-3.5 w-3.5" />
                Add
              </Button>
            </div>
          </div>

          {/* Optional Patient Login Credentials */}
          <div className="rounded-2xl border border-border bg-surface-muted/30 p-4">
            <div className="flex items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-foreground">
                <input
                  type="checkbox"
                  checked={enableLogin}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setEnableLogin(checked);
                    if (checked && !loginPassword) {
                      handleAutoGenerateCreds();
                    }
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                <KeyRound className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                Protect with Patient Login Credentials
              </label>

              {enableLogin && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={handleAutoGenerateCreds}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Auto-Generate
                </Button>
              )}
            </div>

            {enableLogin && (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Username
                  </label>
                  <Input
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    placeholder="e.g. sarah.benali"
                    className="h-9 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Password
                  </label>
                  <Input
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Temporary password"
                    className="h-9 font-mono text-xs"
                  />
                </div>
                {errors.patientAuth && (
                  <p className="text-xs text-rose-600 dark:text-rose-400 sm:col-span-2">
                    {errors.patientAuth}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Smart Recurring Check-In Scheduler */}
          <div className="rounded-2xl border border-border bg-surface-muted/30 p-4">
            <div className="mb-2.5 flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              <span className="text-sm font-medium text-foreground">Check-In Schedule</span>
              <span className="text-xs font-normal text-muted-foreground">(recurring cadence)</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'One-time', days: 0 },
                { label: 'Every 3 days', days: 3 },
                { label: 'Every 7 days', days: 7 },
                { label: 'Every 14 days', days: 14 },
                { label: 'Every 30 days', days: 30 },
              ].map((opt) => {
                const active = recurrenceIntervalDays === opt.days;
                return (
                  <button
                    key={opt.days}
                    type="button"
                    onClick={() => setRecurrenceIntervalDays(opt.days)}
                    className={cn(
                      'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                      active
                        ? 'border-sky-500 bg-sky-50 text-sky-800 shadow-sm dark:border-sky-400 dark:bg-sky-950/60 dark:text-sky-200'
                        : 'border-border bg-surface text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {recurrenceIntervalDays > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <label className="text-xs font-medium text-muted-foreground">
                  Total Rounds:
                </label>
                <div className="inline-flex items-center gap-1">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setTotalRounds(n)}
                      className={cn(
                        'h-7 w-7 rounded-lg border text-xs font-semibold transition-colors',
                        totalRounds === n
                          ? 'border-teal-500 bg-teal-600 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950'
                          : 'border-border bg-surface text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-teal-700 dark:text-teal-300">
                  {totalRounds} check-in{totalRounds === 1 ? '' : 's'} · every {recurrenceIntervalDays} days
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">
                Due Date <span className="text-xs font-normal text-muted-foreground">(optional)</span>
              </label>
              <Input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>

            <div className="flex flex-col justify-end gap-2">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground transition-colors hover:bg-surface-muted">
                <input
                  type="checkbox"
                  checked={painScaleRequired}
                  onChange={(e) => setPainScaleRequired(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                Include 1–10 pain scale
              </label>
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground transition-colors hover:bg-surface-muted">
                <input
                  type="checkbox"
                  checked={requireVideo}
                  onChange={(e) => setRequireVideo(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                Request short video clip
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="ghost" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              Create & Generate Link
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
