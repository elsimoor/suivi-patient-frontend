'use client';

import React, { useMemo } from 'react';
import type { FollowUpSubmission } from '@/lib/types';
import { formatDate } from '@/lib/utils';

interface PainTrendChartProps {
  submissions: FollowUpSubmission[];
}

function getDotColor(pain: number): string {
  if (pain <= 3) return '#14b8a6'; // teal-500
  if (pain <= 6) return '#f59e0b'; // amber-500
  return '#f43f5e'; // rose-500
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
      <div className="flex h-36 items-center justify-center rounded-2xl border border-dashed border-border bg-surface-muted/30 px-4 text-center">
        <p className="text-xs text-muted-foreground">
          No pain level data recorded yet. Scores will appear here as submissions arrive.
        </p>
      </div>
    );
  }

  const width = 600;
  const height = 210;
  const padLeft = 36;
  const padRight = 22;
  const padTop = 22;
  const padBottom = 38;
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
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <span className="h-2.5 w-2.5 rounded-full bg-teal-500" />
            Low (1–3)
          </span>
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            Moderate (4–6)
          </span>
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
            High (7–10)
          </span>
        </div>

        <div className="flex items-center gap-3 font-medium">
          <span className="text-muted-foreground">
            Avg: <strong className="text-foreground">{avg}/10</strong>
          </span>
          {delta !== null && (
            <span
              className={
                delta < 0
                  ? 'text-teal-600 dark:text-teal-400'
                  : delta > 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-muted-foreground'
              }
            >
              {delta < 0 ? `↓ ${Math.abs(delta)} improved` : delta > 0 ? `↑ +${delta} higher` : 'Stable'}
            </span>
          )}
        </div>
      </div>

      {/* Inline responsive SVG */}
      <div className="w-full overflow-hidden rounded-2xl border border-border bg-surface-muted/20 p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full"
          role="img"
          aria-label="Pain level trend chart"
        >
          <defs>
            <linearGradient id="painAreaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#14b8a6" stopOpacity="0.02" />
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
                  strokeOpacity="0.1"
                  strokeDasharray={val === 1 ? undefined : '4 4'}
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
          {areaPath && <path d={areaPath} fill="url(#painAreaGradient)" />}

          {/* Trend line */}
          {points.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke="#0284c7"
              strokeWidth="2.5"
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
                  r="8"
                  fill={color}
                  fillOpacity="0.18"
                />
                <circle
                  cx={cx}
                  cy={cy}
                  r="4.5"
                  fill={color}
                  stroke="white"
                  strokeWidth="2"
                />
                <text
                  x={cx}
                  y={cy - 11}
                  textAnchor="middle"
                  className="fill-foreground text-[11px] font-bold"
                >
                  {p.pain}
                </text>
                <text
                  x={cx}
                  y={height - 12}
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
