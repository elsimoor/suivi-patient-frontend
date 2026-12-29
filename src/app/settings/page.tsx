'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  Activity,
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
  Settings,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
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
      toast.success('Default follow-up templates saved');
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
  const dbHealthy = dbStatus.includes('connect') || dbStatus.includes('ok') || dbStatus.includes('up') || Boolean(health?.status === 'ok');
  const apiHealthUrl = `${getApiBaseUrl()}/api/health`;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Header */}
      <div className="mb-6">
        <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-sky-200/80 bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300">
          <Settings className="h-3 w-3" />
          Clinic Control Panel
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage clinic account details, inspect cloud infrastructure health, and customize default follow-up templates.
        </p>
      </div>

      <div className="space-y-6">
        {/* Account & System Health Row */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Account & Role Card */}
          <Card className="p-6 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-teal-500 text-white shadow-sm">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-foreground">Account & Role</h2>
                  <p className="text-xs text-muted-foreground">Authenticated clinic profile</p>
                </div>
              </div>
              <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300">
                Dentist — Full Access
              </span>
            </div>

            <div className="space-y-3 rounded-2xl border border-border/80 bg-slate-50/70 p-4 dark:bg-slate-950/50">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Display Name</span>
                <span className="font-semibold text-foreground">{displayName}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Email</span>
                <span className="font-mono text-xs text-foreground">
                  {dentistEmail || '—'}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Role Scope</span>
                <span className="capitalize font-semibold text-teal-700 dark:text-teal-300">
                  {role}
                </span>
              </div>
            </div>
          </Card>

          {/* System Health Card */}
          <Card className="p-6 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400">
                  <Activity className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-foreground">System Health</h2>
                  <p className="text-xs text-muted-foreground">Live cloud service status</p>
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={checkHealth}
                loading={checkingHealth}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Check
              </Button>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between rounded-xl border border-border/80 bg-slate-50/70 px-3.5 py-2.5 dark:bg-slate-950/50">
                <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Database className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                  MongoDB Atlas
                </span>
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                    dbHealthy
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
                  )}
                >
                  <CheckCircle2 className="h-3 w-3" />
                  {checkingHealth
                    ? 'Checking…'
                    : health?.database || (dbHealthy ? 'Connected' : 'Unknown')}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border/80 bg-slate-50/70 px-3.5 py-2.5 dark:bg-slate-950/50">
                <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                  {isFirebase ? (
                    <Cloud className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                  ) : (
                    <HardDrive className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  )}
                  Firebase Storage
                </span>
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                    isFirebase
                      ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
                  )}
                >
                  {checkingHealth
                    ? 'Checking…'
                    : isFirebase
                      ? 'Enabled'
                      : 'Local Fallback'}
                </span>
              </div>
            </div>
          </Card>
        </div>

        {/* Default Follow-Up Templates */}
        <Card className="p-6 dark:bg-slate-900">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Default Follow-Up Instructions & Care Checklist
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Saved in your browser for instant reuse whenever you open New Follow-Up.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" size="sm" variant="ghost" onClick={handleResetDefaults}>
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
              <Button type="button" size="sm" variant="primary" onClick={handleSaveDefaults}>
                <Save className="h-3.5 w-3.5" />
                Save Defaults
              </Button>
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <label
                htmlFor="default-instructions"
                className="mb-1.5 block text-sm font-medium text-foreground"
              >
                Default Patient Instructions
              </label>
              <Textarea
                id="default-instructions"
                rows={3}
                value={defaultInstructions}
                onChange={(e) => setDefaultInstructions(e.target.value)}
                placeholder="Instructions shown by default when creating a new follow-up..."
                className="dark:bg-slate-950"
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
                  <CheckSquare className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                  Default Care Checklist
                </span>
                <span className="text-xs text-muted-foreground">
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
                          ? 'border-teal-500 bg-teal-50 text-teal-800 dark:border-teal-400 dark:bg-teal-950/60 dark:text-teal-200'
                          : 'border-border bg-white text-muted-foreground hover:text-foreground dark:bg-slate-950',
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
                  placeholder="Add custom default checklist task..."
                  className="dark:bg-slate-950"
                />
                <Button type="button" variant="outline" onClick={handleAddChecklistItem}>
                  <Plus className="h-4 w-4" />
                  Add
                </Button>
              </div>

              {defaultChecklist.length > 0 && (
                <ul className="mt-3 space-y-1.5">
                  {defaultChecklist.map((item) => (
                    <li
                      key={item}
                      className="flex items-center justify-between rounded-xl border border-border/80 bg-slate-50/70 px-3 py-2 text-xs text-foreground dark:bg-slate-950/50"
                    >
                      <span>{item}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveChecklistItem(item)}
                        aria-label={`Remove ${item}`}
                        className="rounded-md p-1 text-muted-foreground hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Card>

        {/* Quick Links */}
        <Card className="p-6 dark:bg-slate-900">
          <h2 className="mb-3 text-base font-semibold text-foreground">Quick Links</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <a
              href="/portal/login"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-2xl border border-border bg-slate-50/70 px-4 py-3.5 transition-colors hover:border-teal-300 hover:bg-teal-50/60 dark:bg-slate-950/50 dark:hover:border-teal-800 dark:hover:bg-teal-950/30"
            >
              <div>
                <p className="text-sm font-semibold text-foreground">Patient Portal</p>
                <p className="text-xs text-muted-foreground">/portal/login</p>
              </div>
              <ExternalLink className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            </a>

            <a
              href={apiHealthUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-2xl border border-border bg-slate-50/70 px-4 py-3.5 transition-colors hover:border-sky-300 hover:bg-sky-50/60 dark:bg-slate-950/50 dark:hover:border-sky-800 dark:hover:bg-sky-950/30"
            >
              <div>
                <p className="text-sm font-semibold text-foreground">API Health Endpoint</p>
                <p className="truncate font-mono text-xs text-muted-foreground">{apiHealthUrl}</p>
              </div>
              <ExternalLink className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            </a>
          </div>
        </Card>
      </div>
    </div>
  );
}
