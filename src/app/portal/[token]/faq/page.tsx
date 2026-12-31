'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, MessageSquare, PhoneCall, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { usePortalToken } from '@/components/portal/PortalTokenContext';
import { FAQ_ITEMS } from '@/components/portal/portalData';
import { cn } from '@/lib/utils';

export default function PortalFaqPage() {
  const { token, portal } = usePortalToken();
  const [openFaqId, setOpenFaqId] = useState<string>('swelling');

  if (!portal) return null;

  const base = `/portal/${token}`;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-surface p-5">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          FAQ & Recovery Safety
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Practical guidance to help you heal comfortably between dental check-ins.
        </p>
      </div>

      {/* Accordion recovery guides */}
      <div className="space-y-2.5">
        {FAQ_ITEMS.map((item) => {
          const isOpen = openFaqId === item.id;
          return (
            <div
              key={item.id}
              className="overflow-hidden rounded-2xl border border-border bg-surface"
            >
              <button
                type="button"
                onClick={() => setOpenFaqId(isOpen ? '' : item.id)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-surface-muted/40"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">{item.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.summary}</p>
                </div>
                <ChevronDown
                  className={cn(
                    'h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200',
                    isOpen && 'rotate-180 text-teal-700 dark:text-teal-400',
                  )}
                  strokeWidth={1.75}
                />
              </button>
              {isOpen && (
                <div className="border-t border-border bg-surface-muted/20 px-5 py-4">
                  <p className="text-sm leading-relaxed text-foreground">{item.content}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* When to call the clinic safety notice */}
      <div className="rounded-2xl border border-border bg-surface-muted/40 p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface text-teal-700 dark:text-teal-400">
            <PhoneCall className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <div className="flex-1">
            <h2 className="text-sm font-semibold text-foreground">When to Call the Clinic</h2>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-muted-foreground">
              <li>• Pain or swelling that worsens after day 3</li>
              <li>• Bleeding that continues after gentle gauze pressure</li>
              <li>• Fever, chills, or difficulty swallowing or opening your jaw</li>
              <li>• A loose or lost dressing, crown, or suture causing irritation</li>
            </ul>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" strokeWidth={1.75} />
                For non-urgent questions, reach out via Messages anytime.
              </p>
              <Link href={`${base}/messages`}>
                <Button variant="teal" size="sm">
                  <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Message Your Dentist
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
