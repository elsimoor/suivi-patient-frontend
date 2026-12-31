'use client';

import React from 'react';
import Link from 'next/link';
import { History } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { PainTrendChart } from '@/components/PainTrendChart';
import { usePortalToken } from '@/components/portal/PortalTokenContext';
import { getMediaUrl } from '@/lib/api';
import { getAngleLabel } from '@/lib/types';
import { cn, formatDate, getPainMeta } from '@/lib/utils';

export default function PortalHistoryPage() {
  const { token, portal, pastSubmissions } = usePortalToken();

  if (!portal) return null;

  const base = `/portal/${token}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Past Submissions ({pastSubmissions.length})
          </h1>
          <p className="text-xs text-muted-foreground">
            Track your comfort over time and review photos or videos you have previously shared.
          </p>
        </div>
        <Link href={base}>
          <Button variant="outline" size="sm">
            Back to Check-In
          </Button>
        </Link>
      </div>

      {pastSubmissions.length > 0 && (
        <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <div className="mb-3">
            <h2 className="text-sm font-semibold text-foreground">Comfort & Pain Trend</h2>
            <p className="text-xs text-muted-foreground">
              Lower scores mean better comfort as you recover.
            </p>
          </div>
          <PainTrendChart submissions={portal.submissions || []} />
        </div>
      )}

      {pastSubmissions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center">
          <History
            className="mx-auto mb-2 h-8 w-8 text-muted-foreground/60"
            strokeWidth={1.75}
          />
          <p className="text-sm font-semibold text-foreground">No past submissions yet</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Once you submit your first set of photos, your timeline will appear here.
          </p>
          <div className="mt-4">
            <Link href={base}>
              <Button variant="teal" size="sm">
                Start Check-In
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        pastSubmissions.map((sub, idx) => {
          const pMeta = getPainMeta(sub.painLevel);
          const photos = (sub.media || []).filter((m) => m.kind === 'image');
          const videos = (sub.media || []).filter((m) => m.kind === 'video');
          return (
            <div
              key={sub._id || idx}
              className="rounded-2xl border border-border bg-surface p-4 sm:p-5"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Update #{pastSubmissions.length - idx}
                  </p>
                  <p className="text-xs tabular-nums text-muted-foreground">
                    {formatDate(sub.submittedAt, true)}
                  </p>
                </div>
                {sub.painLevel ? (
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums',
                      pMeta.bgClass,
                      pMeta.colorClass,
                      pMeta.borderClass,
                    )}
                  >
                    <span>{pMeta.emoji}</span>
                    {sub.painLevel}/10
                  </span>
                ) : null}
              </div>

              {sub.patientNote && (
                <p className="mb-3 rounded-xl bg-surface-muted/40 p-2.5 text-xs leading-relaxed text-foreground">
                  {sub.patientNote}
                </p>
              )}

              {photos.length > 0 && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {photos.map((photo, pIdx) => (
                    <div
                      key={photo._id || pIdx}
                      className="relative aspect-square overflow-hidden rounded-xl border border-border bg-slate-950/5"
                    >
                      <img
                        src={getMediaUrl(photo.url)}
                        alt={getAngleLabel(photo.angle)}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 to-transparent p-1.5">
                        <p className="truncate text-[10px] font-medium text-white">
                          {getAngleLabel(photo.angle)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {videos.length > 0 && (
                <div className="mt-3 space-y-2">
                  {videos.map((vid, vIdx) => (
                    <div
                      key={vid._id || vIdx}
                      className="overflow-hidden rounded-xl border border-border bg-slate-950"
                    >
                      <video
                        src={getMediaUrl(vid.url)}
                        controls
                        className="max-h-64 w-full"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
