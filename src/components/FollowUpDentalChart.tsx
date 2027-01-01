'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  FileText,
  GitCompareArrows,
  RotateCcw,
  Save,
  Stethoscope,
} from 'lucide-react';
import { toast } from 'sonner';
import { updateFollowUpDentalChart } from '@/lib/api';
import {
  TOOTH_STATUS_META,
  TOOTH_STATUSES,
  type DentalChartMap,
  type ToothRecord,
  type ToothStatus,
} from '@/lib/types';
import { cn, formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { useTheme } from '@/components/ThemeProvider';

type DentitionMode = 'adult' | 'pediatric';

const ADULT_UPPER_LEFT = ['18', '17', '16', '15', '14', '13', '12', '11'];
const ADULT_UPPER_RIGHT = ['21', '22', '23', '24', '25', '26', '27', '28'];
const ADULT_LOWER_LEFT = ['48', '47', '46', '45', '44', '43', '42', '41'];
const ADULT_LOWER_RIGHT = ['31', '32', '33', '34', '35', '36', '37', '38'];

const PEDIATRIC_UPPER_LEFT = ['55', '54', '53', '52', '51'];
const PEDIATRIC_UPPER_RIGHT = ['61', '62', '63', '64', '65'];
const PEDIATRIC_LOWER_LEFT = ['85', '84', '83', '82', '81'];
const PEDIATRIC_LOWER_RIGHT = ['71', '72', '73', '74', '75'];

const QUADRANT_NAMES: Record<string, string> = {
  '1': 'Upper Right (Q1)',
  '2': 'Upper Left (Q2)',
  '3': 'Lower Left (Q3)',
  '4': 'Lower Right (Q4)',
  '5': 'Upper Right Primary (Q5)',
  '6': 'Upper Left Primary (Q6)',
  '7': 'Lower Left Primary (Q7)',
  '8': 'Lower Right Primary (Q8)',
};

const ADULT_TOOTH_NAMES: Record<string, string> = {
  '1': 'Central Incisor',
  '2': 'Lateral Incisor',
  '3': 'Canine',
  '4': 'First Premolar',
  '5': 'Second Premolar',
  '6': 'First Molar',
  '7': 'Second Molar',
  '8': 'Third Molar',
};

const PEDIATRIC_TOOTH_NAMES: Record<string, string> = {
  '1': 'Central Incisor',
  '2': 'Lateral Incisor',
  '3': 'Canine',
  '4': 'First Molar',
  '5': 'Second Molar',
};

function isPrimaryCode(code: string): boolean {
  return ['5', '6', '7', '8'].includes(code[0]);
}

function detectDefaultMode(chart?: DentalChartMap): DentitionMode {
  if (!chart) return 'adult';
  const keys = Object.keys(chart).filter((k) => {
    const rec = chart[k];
    return rec && (rec.status !== 'healthy' || Boolean(rec.note?.trim()));
  });
  if (keys.length === 0) return 'adult';
  return keys.every(isPrimaryCode) ? 'pediatric' : 'adult';
}

function getToothLabel(code: string): string {
  const q = code[0];
  const n = code[1];
  const quadrant = QUADRANT_NAMES[q] || `Q${q}`;
  const name = isPrimaryCode(code)
    ? PEDIATRIC_TOOTH_NAMES[n] || `Tooth ${n}`
    : ADULT_TOOTH_NAMES[n] || `Tooth ${n}`;
  return `${quadrant} · ${name}`;
}

function getToothKind(code: string): 'molar' | 'premolar' | 'canine' | 'incisor' {
  const n = Number(code[1]);
  if (isPrimaryCode(code)) {
    if (n >= 4) return 'molar';
    if (n === 3) return 'canine';
    return 'incisor';
  }
  if (n >= 6) return 'molar';
  if (n >= 4) return 'premolar';
  if (n === 3) return 'canine';
  return 'incisor';
}

interface ToothGlyphProps {
  code: string;
  arch: 'upper' | 'lower';
  status: ToothStatus;
  hasNote: boolean;
  changed: boolean;
  selected: boolean;
  isDark: boolean;
  compact: boolean;
  onClick: () => void;
}

function ToothGlyph({
  code,
  arch,
  status,
  hasNote,
  changed,
  selected,
  isDark,
  compact,
  onClick,
}: ToothGlyphProps) {
  const meta = TOOTH_STATUS_META[status];
  const kind = getToothKind(code);
  const fill = isDark ? meta.darkFillHex : meta.fillHex;
  const stroke = isDark ? meta.darkStrokeHex : meta.strokeHex;
  const isMissing = status === 'missing';

  const crownPath =
    kind === 'molar'
      ? 'M6 9C6 5.5 9.5 4 12 4.5C14.5 4 18 5.5 18 9C18 11.5 19.2 13 19 16.5C18.8 19.5 16.8 21.5 14.8 21.5C13.6 21.5 12.8 20.4 12 20.4C11.2 20.4 10.4 21.5 9.2 21.5C7.2 21.5 5.2 19.5 5 16.5C4.8 13 6 11.5 6 9Z'
      : kind === 'premolar'
        ? 'M7.2 9C7.2 5.8 9.6 4.5 12 4.5C14.4 4.5 16.8 5.8 16.8 9C16.8 11.5 17.6 13.5 17.2 17C16.9 19.8 15 21.5 12 21.5C9 21.5 7.1 19.8 6.8 17C6.4 13.5 7.2 11.5 7.2 9Z'
        : kind === 'canine'
          ? 'M8 10C8 6.8 10.2 3.8 12 3.5C13.8 3.8 16 6.8 16 10C16 12.6 16.4 15 15.8 18C15.3 20.3 13.8 21.5 12 21.5C10.2 21.5 8.7 20.3 8.2 18C7.6 15 8 12.6 8 10Z'
          : 'M8 6.5C8 4.8 9.8 4 12 4C14.2 4 16 4.8 16 6.5C16 10 15.8 14 15.3 18.2C15 20.4 13.6 21.5 12 21.5C10.4 21.5 9 20.4 8.7 18.2C8.2 14 8 10 8 6.5Z';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Tooth ${code} — ${meta.label}${changed ? ' (changed vs previous round)' : ''}${hasNote ? ' (has note)' : ''}`}
      aria-pressed={selected}
      className={cn(
        'group relative flex flex-1 min-w-0 flex-col items-center gap-0.5 rounded-md px-0.5 py-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        selected
          ? 'bg-primary/10 ring-2 ring-primary'
          : changed
            ? 'bg-amber-50/70 ring-1 ring-amber-400/80 hover:bg-amber-50 dark:bg-amber-950/25 dark:ring-amber-500/70 dark:hover:bg-amber-950/40'
            : 'hover:bg-surface-muted/80',
      )}
    >
      {arch === 'upper' && (
        <span
          className={cn(
            'text-[10px] font-medium tabular-nums leading-none',
            selected
              ? 'font-semibold text-primary'
              : changed
                ? 'font-semibold text-amber-700 dark:text-amber-300'
                : 'text-muted-foreground group-hover:text-foreground',
          )}
        >
          {code}
        </span>
      )}

      <div
        className={cn(
          'relative flex aspect-[24/26] w-full items-center justify-center',
          compact ? 'max-w-[26px]' : 'max-w-[34px]',
        )}
      >
        <svg
          viewBox="0 0 24 26"
          className={cn(
            'h-full w-full transition-transform duration-150',
            selected ? 'scale-105' : 'group-hover:scale-105',
            arch === 'lower' && 'rotate-180',
          )}
          aria-hidden="true"
        >
          <path
            d={crownPath}
            fill={fill}
            stroke={stroke}
            strokeWidth={selected ? 2 : 1.5}
            strokeDasharray={isMissing ? '3 2' : undefined}
            strokeLinejoin="round"
            opacity={isMissing ? 0.55 : 1}
          />
          {status === 'root_canal' && (
            <path
              d="M12 7v11"
              stroke={stroke}
              strokeWidth={1.75}
              strokeLinecap="round"
            />
          )}
          {status === 'implant' && (
            <>
              <path d="M9.5 11h5" stroke={stroke} strokeWidth={1.4} strokeLinecap="round" />
              <path d="M9.5 14h5" stroke={stroke} strokeWidth={1.4} strokeLinecap="round" />
              <path d="M10 17h4" stroke={stroke} strokeWidth={1.4} strokeLinecap="round" />
            </>
          )}
          {isMissing && (
            <>
              <path d="M7.5 8l9 10" stroke={stroke} strokeWidth={1.75} strokeLinecap="round" />
              <path d="M16.5 8l-9 10" stroke={stroke} strokeWidth={1.75} strokeLinecap="round" />
            </>
          )}
        </svg>

        {hasNote && (
          <span
            className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-primary ring-2 ring-surface"
            title="Clinical note attached"
          />
        )}
        {changed && (
          <span
            className="absolute -bottom-0.5 -left-0.5 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-surface"
            title="Changed since previous round"
          />
        )}
      </div>

      {arch === 'lower' && (
        <span
          className={cn(
            'text-[10px] font-medium tabular-nums leading-none',
            selected
              ? 'font-semibold text-primary'
              : changed
                ? 'font-semibold text-amber-700 dark:text-amber-300'
                : 'text-muted-foreground group-hover:text-foreground',
          )}
        >
          {code}
        </span>
      )}
    </button>
  );
}

interface ToothDiffEntry {
  code: string;
  prevStatus: ToothStatus;
  currStatus: ToothStatus;
  statusChanged: boolean;
  noteChanged: boolean;
  prevNote: string;
  currNote: string;
}

export interface FollowUpDentalChartProps {
  followUpId: string;
  roundNumber?: number | null;
  initialChart?: DentalChartMap;
  previousChart?: DentalChartMap;
  previousLabel?: string;
  onSaved?: (chart: DentalChartMap) => void;
}

export function FollowUpDentalChart({
  followUpId,
  roundNumber,
  initialChart,
  previousChart,
  previousLabel = 'Previous Round',
  onSaved,
}: FollowUpDentalChartProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const initialMode = useMemo(() => detectDefaultMode(initialChart), [initialChart]);
  const [mode, setMode] = useState<DentitionMode>(initialMode);
  const [chart, setChart] = useState<DentalChartMap>(() => initialChart ?? {});
  const [selectedTooth, setSelectedTooth] = useState<string>(
    initialMode === 'pediatric' ? '51' : '11',
  );
  const [draftStatus, setDraftStatus] = useState<ToothStatus>('healthy');
  const [draftNote, setDraftNote] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  // Sync chart and auto-detected mode when switching follow-up rounds
  useEffect(() => {
    const nextChart = initialChart ?? {};
    const nextMode = detectDefaultMode(nextChart);
    setChart(nextChart);
    setMode(nextMode);
    setSelectedTooth((prev) => {
      if (nextMode === 'pediatric' && !isPrimaryCode(prev)) return '51';
      if (nextMode === 'adult' && isPrimaryCode(prev)) return '11';
      return prev;
    });
    setDirty(false);
  }, [followUpId, initialChart]);

  // Keep inspector synced with currently selected tooth
  useEffect(() => {
    const rec: ToothRecord | undefined = chart[selectedTooth];
    setDraftStatus(rec?.status ?? 'healthy');
    setDraftNote(rec?.note ?? '');
  }, [selectedTooth, chart]);

  const handleModeChange = (nextMode: DentitionMode) => {
    setMode(nextMode);
    if (nextMode === 'adult' && isPrimaryCode(selectedTooth)) {
      setSelectedTooth('11');
    } else if (nextMode === 'pediatric' && !isPrimaryCode(selectedTooth)) {
      setSelectedTooth('51');
    }
  };

  const applyDraftToChart = (
    current: DentalChartMap,
    tooth: string,
    status: ToothStatus,
    note: string,
  ): DentalChartMap => {
    const next = { ...current };
    const cleanNote = note.trim();
    if (status === 'healthy' && !cleanNote) {
      delete next[tooth];
    } else {
      next[tooth] = {
        status,
        ...(cleanNote ? { note: cleanNote } : {}),
        updatedAt: new Date().toISOString(),
      };
    }
    return next;
  };

  const handleSelectStatus = (status: ToothStatus) => {
    setDraftStatus(status);
    setChart((prev) => applyDraftToChart(prev, selectedTooth, status, draftNote));
    setDirty(true);
  };

  const handleNoteChange = (note: string) => {
    setDraftNote(note);
    setChart((prev) => applyDraftToChart(prev, selectedTooth, draftStatus, note));
    setDirty(true);
  };

  const handleResetTooth = () => {
    setDraftStatus('healthy');
    setDraftNote('');
    setChart((prev) => {
      const next = { ...prev };
      delete next[selectedTooth];
      return next;
    });
    setDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await updateFollowUpDentalChart(followUpId, chart);
      const savedChart: DentalChartMap = res?.dentalChart ?? chart;
      setChart(savedChart);
      setDirty(false);
      onSaved?.(savedChart);
      toast.success('Round dental chart saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save dental chart');
    } finally {
      setSaving(false);
    }
  };

  const diffEntries = useMemo<ToothDiffEntry[]>(() => {
    if (!previousChart) return [];
    const codes = Array.from(
      new Set([...Object.keys(previousChart), ...Object.keys(chart)]),
    ).sort((a, b) => a.localeCompare(b));

    const diffs: ToothDiffEntry[] = [];
    for (const code of codes) {
      const prevStatus: ToothStatus = previousChart[code]?.status ?? 'healthy';
      const currStatus: ToothStatus = chart[code]?.status ?? 'healthy';
      const prevNote = (previousChart[code]?.note ?? '').trim();
      const currNote = (chart[code]?.note ?? '').trim();
      const statusChanged = prevStatus !== currStatus;
      const noteChanged = prevNote !== currNote;
      if (statusChanged || noteChanged) {
        diffs.push({
          code,
          prevStatus,
          currStatus,
          statusChanged,
          noteChanged,
          prevNote,
          currNote,
        });
      }
    }
    return diffs;
  }, [chart, previousChart]);

  const changedToothSet = useMemo(
    () => new Set(diffEntries.map((d) => d.code)),
    [diffEntries],
  );

  const statusCounts = useMemo(() => {
    const counts: Record<ToothStatus, number> = {
      healthy: 0,
      caries: 0,
      filling: 0,
      crown: 0,
      root_canal: 0,
      implant: 0,
      missing: 0,
      watch: 0,
    };
    const relevantTeeth =
      mode === 'adult'
        ? [...ADULT_UPPER_LEFT, ...ADULT_UPPER_RIGHT, ...ADULT_LOWER_LEFT, ...ADULT_LOWER_RIGHT]
        : [
            ...PEDIATRIC_UPPER_LEFT,
            ...PEDIATRIC_UPPER_RIGHT,
            ...PEDIATRIC_LOWER_LEFT,
            ...PEDIATRIC_LOWER_RIGHT,
          ];
    for (const code of relevantTeeth) {
      const st = chart[code]?.status ?? 'healthy';
      counts[st]++;
    }
    return counts;
  }, [chart, mode]);

  const notedEntries = useMemo(() => {
    return Object.entries(chart)
      .filter(([, rec]) => rec.status !== 'healthy' || Boolean(rec.note?.trim()))
      .sort(([a], [b]) => a.localeCompare(b));
  }, [chart]);

  const upperLeft = mode === 'adult' ? ADULT_UPPER_LEFT : PEDIATRIC_UPPER_LEFT;
  const upperRight = mode === 'adult' ? ADULT_UPPER_RIGHT : PEDIATRIC_UPPER_RIGHT;
  const lowerLeft = mode === 'adult' ? ADULT_LOWER_LEFT : PEDIATRIC_LOWER_LEFT;
  const lowerRight = mode === 'adult' ? ADULT_LOWER_RIGHT : PEDIATRIC_LOWER_RIGHT;

  const selectedRecord = chart[selectedTooth];
  const selectedDiff = diffEntries.find((d) => d.code === selectedTooth);

  const focusTooth = (code: string) => {
    setMode(isPrimaryCode(code) ? 'pediatric' : 'adult');
    setSelectedTooth(code);
  };

  return (
    <Card>
      <CardHeader className="border-b border-border pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="flex items-center gap-2">
                <Stethoscope className="h-4 w-4 text-primary" strokeWidth={1.75} />
                Dental Chart (FDI Odontogram)
              </CardTitle>
              <span className="inline-flex items-center rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-teal-700 dark:border-teal-800/70 dark:bg-teal-950/50 dark:text-teal-300">
                Round {roundNumber || 1}
              </span>
              {dirty ? (
                <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300">
                  Unsaved changes
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300">
                  <Check className="h-3 w-3" strokeWidth={2} />
                  Saved
                </span>
              )}
            </div>
            <CardDescription className="mt-1">
              Track tooth-level status and notes for this round{previousChart ? `, compared with ${previousLabel}` : ''}.
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex w-fit items-center rounded-lg border border-border bg-surface-muted p-0.5">
              <button
                type="button"
                onClick={() => handleModeChange('adult')}
                className={cn(
                  'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                  mode === 'adult'
                    ? 'bg-surface text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                Adult <span className="tabular-nums text-muted-foreground">(32)</span>
              </button>
              <button
                type="button"
                onClick={() => handleModeChange('pediatric')}
                className={cn(
                  'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                  mode === 'pediatric'
                    ? 'bg-surface text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                Pediatric <span className="tabular-nums text-muted-foreground">(20)</span>
              </button>
            </div>

            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={handleSave}
              loading={saving}
              disabled={saving || !dirty}
            >
              <Save className="h-3.5 w-3.5" strokeWidth={1.75} />
              Save Chart
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-5 pt-5">
        {/* Main Grid: Odontogram + Side Inspector */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Odontogram */}
          <div className="space-y-4 lg:col-span-8">
            <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
              <span>Right (Patient&apos;s Right)</span>
              <span className="uppercase tracking-wider">Maxillary (Upper Arch)</span>
              <span>Left (Patient&apos;s Left)</span>
            </div>

            {/* Upper Arch */}
            <div className="flex w-full items-center rounded-xl border border-border bg-surface-muted/40 px-1.5 py-2.5 sm:px-2 sm:py-3">
              <div className="flex flex-1 min-w-0 items-center gap-[2px]">
                {upperLeft.map((code) => {
                  const rec = chart[code];
                  return (
                    <ToothGlyph
                      key={code}
                      code={code}
                      arch="upper"
                      status={rec?.status ?? 'healthy'}
                      hasNote={Boolean(rec?.note?.trim())}
                      changed={changedToothSet.has(code)}
                      selected={selectedTooth === code}
                      isDark={isDark}
                      compact={mode === 'adult'}
                      onClick={() => setSelectedTooth(code)}
                    />
                  );
                })}
              </div>
              <div className="mx-1.5 h-11 w-px shrink-0 bg-border-strong sm:mx-2 sm:h-12" aria-hidden="true" />
              <div className="flex flex-1 min-w-0 items-center gap-[2px]">
                {upperRight.map((code) => {
                  const rec = chart[code];
                  return (
                    <ToothGlyph
                      key={code}
                      code={code}
                      arch="upper"
                      status={rec?.status ?? 'healthy'}
                      hasNote={Boolean(rec?.note?.trim())}
                      changed={changedToothSet.has(code)}
                      selected={selectedTooth === code}
                      isDark={isDark}
                      compact={mode === 'adult'}
                      onClick={() => setSelectedTooth(code)}
                    />
                  );
                })}
              </div>
            </div>

            {/* Lower Arch */}
            <div className="flex w-full items-center rounded-xl border border-border bg-surface-muted/40 px-1.5 py-2.5 sm:px-2 sm:py-3">
              <div className="flex flex-1 min-w-0 items-center gap-[2px]">
                {lowerLeft.map((code) => {
                  const rec = chart[code];
                  return (
                    <ToothGlyph
                      key={code}
                      code={code}
                      arch="lower"
                      status={rec?.status ?? 'healthy'}
                      hasNote={Boolean(rec?.note?.trim())}
                      changed={changedToothSet.has(code)}
                      selected={selectedTooth === code}
                      isDark={isDark}
                      compact={mode === 'adult'}
                      onClick={() => setSelectedTooth(code)}
                    />
                  );
                })}
              </div>
              <div className="mx-1.5 h-11 w-px shrink-0 bg-border-strong sm:mx-2 sm:h-12" aria-hidden="true" />
              <div className="flex flex-1 min-w-0 items-center gap-[2px]">
                {lowerRight.map((code) => {
                  const rec = chart[code];
                  return (
                    <ToothGlyph
                      key={code}
                      code={code}
                      arch="lower"
                      status={rec?.status ?? 'healthy'}
                      hasNote={Boolean(rec?.note?.trim())}
                      changed={changedToothSet.has(code)}
                      selected={selectedTooth === code}
                      isDark={isDark}
                      compact={mode === 'adult'}
                      onClick={() => setSelectedTooth(code)}
                    />
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-center text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Mandibular (Lower Arch)
            </div>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-3.5">
              {TOOTH_STATUSES.map((st) => {
                const meta = TOOTH_STATUS_META[st];
                const count = statusCounts[st];
                return (
                  <span
                    key={st}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium',
                      meta.badgeClass,
                    )}
                  >
                    <span
                      className={cn('h-2.5 w-2.5 rounded-sm border', meta.swatchClass)}
                      aria-hidden="true"
                    />
                    <span>{meta.label}</span>
                    <span className="tabular-nums opacity-75">{count}</span>
                  </span>
                );
              })}
              {previousChart && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                  <span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden="true" />
                  Changed ({diffEntries.length})
                </span>
              )}
            </div>
          </div>

          {/* Side Inspector */}
          <div className="flex flex-col rounded-xl border border-border bg-surface-muted/25 p-4 lg:col-span-4">
            <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm font-semibold tabular-nums text-primary">
                  {selectedTooth}
                </span>
                <div className="min-w-0">
                  <h4 className="text-sm font-semibold text-foreground leading-tight">
                    Tooth #{selectedTooth}
                  </h4>
                  <p className="truncate text-xs text-muted-foreground">
                    {getToothLabel(selectedTooth)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleResetTooth}
                title="Reset tooth to healthy"
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md border border-border bg-surface px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground"
              >
                <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
                Reset
              </button>
            </div>

            {selectedDiff && (
              <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-2 text-[11px] text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
                <p className="font-semibold">Changed vs {previousLabel}</p>
                {selectedDiff.statusChanged && (
                  <p className="mt-0.5 inline-flex items-center gap-1">
                    <span>{TOOTH_STATUS_META[selectedDiff.prevStatus].label}</span>
                    <ArrowRight className="h-3 w-3" />
                    <span className="font-semibold">
                      {TOOTH_STATUS_META[selectedDiff.currStatus].label}
                    </span>
                  </p>
                )}
                {selectedDiff.noteChanged && (
                  <p className="mt-0.5 opacity-90">Note updated</p>
                )}
              </div>
            )}

            <div className="mt-3.5 space-y-2">
              <label className="text-xs font-medium text-foreground">Clinical Status</label>
              <div className="grid grid-cols-2 gap-1.5">
                {TOOTH_STATUSES.map((st) => {
                  const meta = TOOTH_STATUS_META[st];
                  const active = draftStatus === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => handleSelectStatus(st)}
                      className={cn(
                        'flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs font-medium transition-colors',
                        active
                          ? 'border-primary bg-primary/10 text-foreground'
                          : 'border-border bg-surface text-muted-foreground hover:bg-surface-muted hover:text-foreground',
                      )}
                    >
                      <span
                        className={cn('h-3 w-3 shrink-0 rounded-sm border', meta.swatchClass)}
                        aria-hidden="true"
                      />
                      <span className="truncate">{meta.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-3.5 flex-1 space-y-1.5">
              <label
                htmlFor={`followup-tooth-note-${followUpId}`}
                className="flex items-center gap-1.5 text-xs font-medium text-foreground"
              >
                <FileText className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                Tooth Note
              </label>
              <textarea
                id={`followup-tooth-note-${followUpId}`}
                rows={3}
                maxLength={1000}
                value={draftNote}
                onChange={(e) => handleNoteChange(e.target.value)}
                placeholder="Surface details, healing notes, planned treatment..."
                className="w-full resize-none rounded-lg border border-border bg-surface px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              {selectedRecord?.updatedAt && (
                <p className="text-[11px] tabular-nums text-muted-foreground">
                  Updated {formatDate(selectedRecord.updatedAt, true)}
                </p>
              )}
            </div>

            <Button
              type="button"
              variant="primary"
              size="sm"
              className="mt-3.5 w-full"
              onClick={handleSave}
              loading={saving}
              disabled={saving || !dirty}
            >
              <Save className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{dirty ? 'Save Round Chart' : 'All Changes Saved'}</span>
            </Button>
          </div>
        </div>

        {/* Longitudinal Diff Panel: Changes vs Previous Round */}
        {previousChart && (
          <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-4 dark:border-amber-800/60 dark:bg-amber-950/20">
            <div className="flex items-center justify-between gap-2">
              <h4 className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <GitCompareArrows className="h-4 w-4 text-amber-600 dark:text-amber-400" strokeWidth={1.75} />
                Changes vs {previousLabel}
              </h4>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
                {diffEntries.length}
              </span>
            </div>

            {diffEntries.length === 0 ? (
              <p className="mt-2 text-xs text-muted-foreground">
                No tooth status or note changes recorded compared with {previousLabel}.
              </p>
            ) : (
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {diffEntries.map((diff) => {
                  const prevMeta = TOOTH_STATUS_META[diff.prevStatus];
                  const currMeta = TOOTH_STATUS_META[diff.currStatus];
                  return (
                    <button
                      key={diff.code}
                      type="button"
                      onClick={() => focusTooth(diff.code)}
                      className="flex items-start gap-2.5 rounded-lg border border-border bg-surface p-2.5 text-left transition-colors hover:border-amber-400 dark:hover:border-amber-500/70"
                    >
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-amber-100 text-xs font-semibold tabular-nums text-amber-900 dark:bg-amber-900/60 dark:text-amber-200">
                        {diff.code}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="font-semibold text-foreground">#{diff.code}:</span>
                          {diff.statusChanged ? (
                            <>
                              <span
                                className={cn(
                                  'inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-medium',
                                  prevMeta.badgeClass,
                                )}
                              >
                                {prevMeta.label}
                              </span>
                              <ArrowRight className="h-3 w-3 text-muted-foreground" />
                              <span
                                className={cn(
                                  'inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-medium',
                                  currMeta.badgeClass,
                                )}
                              >
                                {currMeta.label}
                              </span>
                            </>
                          ) : (
                            <span className="text-[11px] font-medium text-muted-foreground">
                              {currMeta.label} (note updated)
                            </span>
                          )}
                        </div>
                        {diff.noteChanged && diff.currNote && (
                          <p className="mt-1 truncate text-[11px] text-muted-foreground">
                            {diff.currNote}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Recorded Findings Summary */}
        {notedEntries.length > 0 && (
          <div className="border-t border-border pt-4">
            <div className="mb-2 flex items-center gap-2">
              <span className="text-xs font-semibold text-foreground">Recorded Findings</span>
              <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
                {notedEntries.length}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {notedEntries.map(([code, rec]) => {
                const meta = TOOTH_STATUS_META[rec.status];
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => focusTooth(code)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition-colors hover:ring-1 hover:ring-primary/50',
                      meta.badgeClass,
                    )}
                    title={rec.note ? `#${code}: ${rec.note}` : getToothLabel(code)}
                  >
                    <span className="font-semibold tabular-nums">#{code}</span>
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
