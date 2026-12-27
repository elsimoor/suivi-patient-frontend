'use client';

import React, { useState } from 'react';
import { z } from 'zod';
import { toast } from 'sonner';
import { Check, Copy, ExternalLink, MessageCircle, Sparkles } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { createFollowUp } from '@/lib/api';
import {
  ALL_DENTAL_ANGLES,
  ANGLE_META,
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

interface CreateFollowUpModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (followUp: FollowUp) => void;
}

export function CreateFollowUpModal({ open, onClose, onCreated }: CreateFollowUpModalProps) {
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientEmail, setPatientEmail] = useState('');
  const [instructions, setInstructions] = useState(
    'Please take clear, well-lit photos of the requested angles so we can check your healing progress.',
  );
  const [dueDate, setDueDate] = useState('');
  const [requestedAngles, setRequestedAngles] = useState<DentalAngle[]>(['frontal', 'lower_occlusal']);
  const [requireVideo, setRequireVideo] = useState(false);
  const [painScaleRequired, setPainScaleRequired] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [createdFollowUp, setCreatedFollowUp] = useState<FollowUp | null>(null);
  const [copied, setCopied] = useState(false);

  const resetForm = () => {
    setPatientName('');
    setPatientPhone('');
    setPatientEmail('');
    setInstructions(
      'Please take clear, well-lit photos of the requested angles so we can check your healing progress.',
    );
    setDueDate('');
    setRequestedAngles(['frontal', 'lower_occlusal']);
    setRequireVideo(false);
    setPainScaleRequired(true);
    setErrors({});
    setCreatedFollowUp(null);
    setCopied(false);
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

    try {
      setSubmitting(true);
      const created = await createFollowUp({
        patientName: parsed.data.patientName,
        patientPhone: parsed.data.patientPhone || undefined,
        patientEmail: parsed.data.patientEmail || undefined,
        instructions: parsed.data.instructions || undefined,
        requestedAngles: parsed.data.requestedAngles,
        requireVideo: parsed.data.requireVideo,
        painScaleRequired: parsed.data.painScaleRequired,
        dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate).toISOString() : null,
      });
      setCreatedFollowUp(created);
      onCreated(created);
      toast.success('Follow-up created and magic link generated');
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

  return (
    <Modal
      open={open}
      onClose={handleClose}
      size="lg"
      title={createdFollowUp ? 'Follow-Up Ready to Share' : 'New Follow-Up Request'}
      description={
        createdFollowUp
          ? 'Send this private link to your patient — no account or app download required.'
          : 'Create a cloud remote follow-up and generate an instant magic portal link.'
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

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <a
              href={buildWhatsAppUrl(createdFollowUp.patientPhone, createdFollowUp.patientName, generatedLink)}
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
