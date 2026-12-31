'use client';

import React, { useMemo } from 'react';
import type { FollowUpSubmission } from '@/lib/types';
import { formatDate } from '@/lib/utils';

interface PainTrendChartProps {
  submissions: FollowUpSubmission[];
}

function getDotColor(pain: number): string {
  if (pain <= 3) return '#0f766e'; // calm teal-700
  if (pain <= 6) return '#d97706'; // muted amber-600
  return '#e11d48'; // muted rose-600
}

export function PainTrendChart({ submissions }: PainTrendChartProps) {
  const points = useMemo(() => {
    return [...submissions]
      .filter((s) => typeof s.painLevel === 'number' && s.painLevel >= 1 && s.painLevel <= 10)
      .sort((a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime())
      .map((s, idx) => ({
        idx,
        pain: Number(s.painLevel),
        date: s.submittedAt,
        label: formatDate(s.submittedAt),
      }));
  }, [submissions]);

  if (points.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-border bg-surface-muted/25 px-4 text-center">
        <p className="text-xs text-muted-foreground">
          No pain scores recorded yet. Scores appear here after submissions.
        </p>
      </div>
    );
  }

  const width = 600;
  const height = 200;
  const padLeft = 34;
  const padRight = 22;
  const padTop = 22;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const getX = (i: number) => {
    if (points.length === 1) return padLeft + plotW / 2;
    return padLeft + (i / (points.length - 1)) * plotW;
  };

  const getY = (pain: number) => {
    return padTop + ((10 - pain) / 9) * plotH;
  };

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.pain).toFixed(1)}`)
    .join(' ');

  const firstX = getX(0).toFixed(1);
  const lastX = getX(points.length - 1).toFixed(1);
  const baseY = (padTop + plotH).toFixed(1);
  const areaPath =
    points.length > 1
      ? `${linePath} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`
      : '';

  const latest = points[points.length - 1];
  const avg = (points.reduce((sum, p) => sum + p.pain, 0) / points.length).toFixed(1);
  const delta = points.length >= 2 ? latest.pain - points[0].pain : null;

  return (
    <div className="space-y-3">
      {/* Mini summary header */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4 text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-teal-700 dark:bg-teal-400" />
            Low (1–3)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-600 dark:bg-amber-400" />
            Moderate (4–6)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-600 dark:bg-rose-400" />
            High (7–10)
          </span>
        </div>

        <div className="flex items-center gap-3 tabular-nums">
          <span className="text-muted-foreground">
            Average <strong className="font-semibold text-foreground">{avg}/10</strong>
          </span>
          {delta !== null && (
            <span
              className={
                delta < 0
                  ? 'font-medium text-teal-700 dark:text-teal-400'
                  : delta > 0
                    ? 'font-medium text-rose-600 dark:text-rose-400'
                    : 'text-muted-foreground'
              }
            >
              {delta < 0 ? `↓ ${Math.abs(delta)} lower` : delta > 0 ? `↑ +${delta} higher` : 'No change'}
            </span>
          )}
        </div>
      </div>

      {/* Inline responsive SVG */}
      <div className="w-full overflow-hidden rounded-xl border border-border bg-surface-muted/15 p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full"
          role="img"
          aria-label="Pain level trend chart"
        >
          <defs>
            <linearGradient id="painAreaCalm" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f766e" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#0f766e" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal gridlines */}
          {[1, 3, 5, 7, 10].map((val) => {
            const y = getY(val);
            return (
              <g key={val}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="currentColor"
                  strokeOpacity="0.09"
                  strokeDasharray={val === 1 ? undefined : '3 3'}
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-muted-foreground text-[10px] font-medium"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* Area fill */}
          {areaPath && <path d={areaPath} fill="url(#painAreaCalm)" />}

          {/* Trend line */}
          {points.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke="#0f766e"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Data points & labels */}
          {points.map((p, i) => {
            const cx = getX(i);
            const cy = getY(p.pain);
            const color = getDotColor(p.pain);
            return (
              <g key={`${p.date}-${i}`}>
                <circle
                  cx={cx}
                  cy={cy}
                  r="4"
                  fill={color}
                  stroke="white"
                  strokeWidth="1.75"
                />
                <text
                  x={cx}
                  y={cy - 10}
                  textAnchor="middle"
                  className="fill-foreground text-[11px] font-semibold"
                >
                  {p.pain}
                </text>
                <text
                  x={cx}
                  y={height - 10}
                  textAnchor="middle"
                  className="fill-muted-foreground text-[10px]"
                >
                  {points.length > 6 && i % 2 === 1 && i !== points.length - 1
                    ? ''
                    : p.label.replace(/,?\s*\d{4}$/, '')}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
