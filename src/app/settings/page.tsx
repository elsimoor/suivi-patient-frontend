'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  CheckCircle2,
  CheckSquare,
  Cloud,
  Database,
  ExternalLink,
  HardDrive,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import {
  DEFAULT_CHECKLIST_STORAGE_KEY,
  DEFAULT_INSTRUCTIONS_STORAGE_KEY,
} from '@/components/CreateFollowUpModal';
import {
  getApiBaseUrl,
  getDentistDisplayName,
  getDentistMe,
  getDentistSessionEmail,
  getHealth,
} from '@/lib/api';
import { CARE_CHECKLIST_PRESETS, type HealthResponse } from '@/lib/types';
import { cn } from '@/lib/utils';

const FALLBACK_INSTRUCTIONS =
  'Please take clear, well-lit photos of the requested angles so we can check your healing progress.';

export default function SettingsPage() {
  const [dentistEmail, setDentistEmail] = useState('');
  const [displayName, setDisplayName] = useState('Dr. Monir');
  const [role, setRole] = useState('dentist');
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(true);

  const [defaultInstructions, setDefaultInstructions] = useState(FALLBACK_INSTRUCTIONS);
  const [defaultChecklist, setDefaultChecklist] = useState<string[]>([]);
  const [newChecklistItem, setNewChecklistItem] = useState('');

  useEffect(() => {
    const cachedEmail = getDentistSessionEmail();
    const cachedName = getDentistDisplayName();
    if (cachedEmail) setDentistEmail(cachedEmail);
    if (cachedName) setDisplayName(cachedName);

    getDentistMe()
      .then((me) => {
        if (me.email) setDentistEmail(me.email);
        if (me.displayName) setDisplayName(me.displayName);
        if (me.role) setRole(me.role);
      })
      .catch(() => null);

    try {
      const savedInst = window.localStorage.getItem(DEFAULT_INSTRUCTIONS_STORAGE_KEY);
      if (savedInst) setDefaultInstructions(savedInst);
      const savedList = window.localStorage.getItem(DEFAULT_CHECKLIST_STORAGE_KEY);
      if (savedList) {
        const parsed = JSON.parse(savedList);
        if (Array.isArray(parsed)) {
          setDefaultChecklist(parsed.filter((x): x is string => typeof x === 'string'));
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const checkHealth = useCallback(async () => {
    try {
      setCheckingHealth(true);
      const data = await getHealth();
      setHealth(data);
    } catch {
      setHealth(null);
      toast.error('Unable to reach backend API health endpoint');
    } finally {
      setCheckingHealth(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  const handleSaveDefaults = () => {
    try {
      window.localStorage.setItem(DEFAULT_INSTRUCTIONS_STORAGE_KEY, defaultInstructions.trim());
      window.localStorage.setItem(DEFAULT_CHECKLIST_STORAGE_KEY, JSON.stringify(defaultChecklist));
      toast.success('Default templates saved');
    } catch {
      toast.error('Could not save settings to local storage');
    }
  };

  const handleResetDefaults = () => {
    setDefaultInstructions(FALLBACK_INSTRUCTIONS);
    setDefaultChecklist([]);
    try {
      window.localStorage.removeItem(DEFAULT_INSTRUCTIONS_STORAGE_KEY);
      window.localStorage.removeItem(DEFAULT_CHECKLIST_STORAGE_KEY);
    } catch {
      // ignore
    }
    toast.success('Defaults reset');
  };

  const handleTogglePreset = (label: string) => {
    setDefaultChecklist((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label],
    );
  };

  const handleAddChecklistItem = () => {
    const trimmed = newChecklistItem.trim();
    if (!trimmed) return;
    if (!defaultChecklist.includes(trimmed)) {
      setDefaultChecklist((prev) => [...prev, trimmed]);
    }
    setNewChecklistItem('');
  };

  const handleRemoveChecklistItem = (label: string) => {
    setDefaultChecklist((prev) => prev.filter((item) => item !== label));
  };

  const isFirebase =
    health?.firebaseEnabled === true ||
    String(health?.storageProvider || health?.storage || '').toLowerCase().includes('firebase');
  const dbStatus = String(health?.database || '').toLowerCase();
  const dbHealthy =
    dbStatus.includes('connect') ||
    dbStatus.includes('ok') ||
    dbStatus.includes('up') ||
    health?.status === 'ok';
  const apiHealthUrl = `${getApiBaseUrl()}/api/health`;

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Settings
        </h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Clinic profile, service health, and default follow-up templates.
        </p>
      </div>

      {/* Account & System Health Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Account */}
        <section className="rounded-xl border border-border bg-surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">Clinic Account</h2>
            <span className="text-xs font-medium text-teal-700 dark:text-teal-400">
              Full Access
            </span>
          </div>

          <dl className="divide-y divide-border text-sm">
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-muted-foreground">Name</dt>
              <dd className="font-medium text-foreground">{displayName}</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-muted-foreground">Email</dt>
              <dd className="font-mono text-xs text-foreground">{dentistEmail || '—'}</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-muted-foreground">Role</dt>
              <dd className="capitalize font-medium text-foreground">{role}</dd>
            </div>
          </dl>
        </section>

        {/* System Health */}
        <section className="rounded-xl border border-border bg-surface p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-foreground">Service Health</h2>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={checkHealth}
              loading={checkingHealth}
            >
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
              Check
            </Button>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between rounded-lg border border-border bg-background px-3.5 py-2.5">
              <span className="flex items-center gap-2 text-sm text-foreground">
                <Database className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                Database
              </span>
              <span
                className={cn(
                  'inline-flex items-center gap-1 text-xs font-medium',
                  dbHealthy
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-400',
                )}
              >
                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                {checkingHealth
                  ? 'Checking…'
                  : health?.database || (dbHealthy ? 'Connected' : 'Unknown')}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border bg-background px-3.5 py-2.5">
              <span className="flex items-center gap-2 text-sm text-foreground">
                {isFirebase ? (
                  <Cloud className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                ) : (
                  <HardDrive className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                )}
                Media Storage
              </span>
              <span className="text-xs font-medium text-foreground">
                {checkingHealth ? 'Checking…' : isFirebase ? 'Firebase' : 'Local Fallback'}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Default Follow-Up Templates */}
      <section className="rounded-xl border border-border bg-surface p-5">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Default Follow-Up Templates
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Pre-filled automatically when creating a new follow-up request.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={handleResetDefaults}>
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
              Reset
            </Button>
            <Button type="button" size="sm" variant="teal" onClick={handleSaveDefaults}>
              <Save className="h-3.5 w-3.5" strokeWidth={1.75} />
              Save Defaults
            </Button>
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <label
              htmlFor="default-instructions"
              className="mb-1.5 block text-xs font-medium text-foreground"
            >
              Default Patient Instructions
            </label>
            <Textarea
              id="default-instructions"
              rows={3}
              value={defaultInstructions}
              onChange={(e) => setDefaultInstructions(e.target.value)}
              placeholder="Instructions shown by default when creating a new follow-up…"
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
                <CheckSquare className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                Default Care Checklist
              </span>
              <span className="text-xs tabular-nums text-muted-foreground">
                {defaultChecklist.length} selected
              </span>
            </div>

            <div className="mb-3 flex flex-wrap gap-1.5">
              {CARE_CHECKLIST_PRESETS.map((preset) => {
                const active = defaultChecklist.includes(preset);
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleTogglePreset(preset)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                      active
                        ? 'border-teal-600/60 bg-teal-700/10 text-teal-800 dark:border-teal-500/60 dark:bg-teal-500/15 dark:text-teal-300'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {active ? '✓ ' : ''}
                    {preset}
                  </button>
                );
              })}
            </div>

            <div className="flex gap-2">
              <Input
                value={newChecklistItem}
                onChange={(e) => setNewChecklistItem(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddChecklistItem();
                  }
                }}
                placeholder="Add custom default checklist task…"
              />
              <Button type="button" variant="outline" onClick={handleAddChecklistItem}>
                <Plus className="h-4 w-4" strokeWidth={1.75} />
                Add
              </Button>
            </div>

            {defaultChecklist.length > 0 && (
              <ul className="mt-3 divide-y divide-border rounded-lg border border-border bg-background">
                {defaultChecklist.map((item) => (
                  <li
                    key={item}
                    className="flex items-center justify-between px-3 py-2 text-xs text-foreground"
                  >
                    <span>{item}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveChecklistItem(item)}
                      aria-label={`Remove ${item}`}
                      className="rounded-md p-1 text-muted-foreground hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Quick Links */}
      <section className="rounded-xl border border-border bg-surface p-5">
        <h2 className="mb-3 text-sm font-semibold text-foreground">Quick Links</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <a
            href="/portal/login"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-lg border border-border bg-background px-4 py-3 transition-colors hover:bg-surface-muted"
          >
            <div>
              <p className="text-sm font-medium text-foreground">Patient Portal</p>
              <p className="text-xs text-muted-foreground">/portal/login</p>
            </div>
            <ExternalLink className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
          </a>

          <a
            href={apiHealthUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-lg border border-border bg-background px-4 py-3 transition-colors hover:bg-surface-muted"
          >
            <div className="min-w-0 pr-3">
              <p className="text-sm font-medium text-foreground">API Health</p>
              <p className="truncate font-mono text-xs text-muted-foreground">{apiHealthUrl}</p>
            </div>
            <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
          </a>
        </div>
      </section>
    </div>
  );
}
