'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  ArrowLeft,
  ArrowRight,
  MessageSquareText,
  RefreshCw,
  Search,
  Send,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/StatusBadge';
import { getMediaUrl, getMessagesInbox, sendDentistMessage } from '@/lib/api';
import type { FollowUpMessage, InboxThread } from '@/lib/types';
import { cn, formatDate, formatRelativeTime } from '@/lib/utils';

const QUICK_REPLIES = [
  'Looks healing well!',
  'Please retake in brighter light',
  'Call the clinic if pain increases',
];

interface GroupedPatientConversation {
  key: string;
  patientName: string;
  patientPhone?: string;
  threads: InboxThread[]; // ordered newest first
  latestThread: InboxThread;
  totalMessages: number;
  lastMessage?: FollowUpMessage | null;
  lastMessageAt?: string;
}

interface TaggedMessage extends FollowUpMessage {
  followUpId: string;
  roundLabel: string;
  roundStatus: InboxThread['status'];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getPatientKey(thread: InboxThread): string {
  const phone = (thread.patientPhone || '').replace(/\D+/g, '');
  if (phone.length >= 6) return `phone:${phone}`;
  const name = (thread.patientName || '').trim().toLowerCase();
  return `name:${name || thread.followUpId}`;
}

function getRoundOrderTs(thread: InboxThread): number {
  const anyThread = thread as InboxThread & { roundNumber?: number; createdAt?: string };
  if (anyThread.createdAt) {
    const t = new Date(anyThread.createdAt).getTime();
    if (!Number.isNaN(t)) return t;
  }
  // MongoDB ObjectIds embed the exact creation second in the first 8 hex characters
  if (/^[0-9a-f]{24}$/i.test(thread.followUpId)) {
    return parseInt(thread.followUpId.slice(0, 8), 16) * 1000;
  }
  return new Date(thread.updatedAt || 0).getTime();
}

function compareRoundsAsc(a: InboxThread, b: InboxThread): number {
  const ra = (a as InboxThread & { roundNumber?: number }).roundNumber;
  const rb = (b as InboxThread & { roundNumber?: number }).roundNumber;
  if (typeof ra === 'number' && typeof rb === 'number' && ra !== rb) {
    return ra - rb;
  }
  return getRoundOrderTs(a) - getRoundOrderTs(b);
}

export default function MessagesPage() {
  const [threads, setThreads] = useState<InboxThread[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedPatientKey, setSelectedPatientKey] = useState<string | null>(null);
  const [selectedRoundId, setSelectedRoundId] = useState<string>('all');
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const loadInbox = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const res = await getMessagesInbox();
      const list = Array.isArray(res?.threads) ? res.threads : [];
      setThreads(list);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load messages inbox';
      toast.error(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadInbox(false);
  }, [loadInbox]);

  // Group follow-up threads into one conversation row per patient
  const groupedConversations = useMemo<GroupedPatientConversation[]>(() => {
    const map = new Map<string, InboxThread[]>();
    for (const t of threads) {
      const key = getPatientKey(t);
      const existing = map.get(key);
      if (existing) {
        existing.push(t);
      } else {
        map.set(key, [t]);
      }
    }

    const groups: GroupedPatientConversation[] = [];
    map.forEach((groupThreads, key) => {
      // Order rounds chronologically (oldest = R1, newest = Rn) so labels match Follow-Up Rounds
      const sortedAsc = [...groupThreads].sort(compareRoundsAsc);
      const sorted = [...sortedAsc].reverse(); // newest first for display
      const latestThread = sorted[0];
      const totalMessages = sorted.reduce(
        (sum, item) => sum + (item.messages?.length ?? item.messageCount ?? 0),
        0,
      );

      // Find newest message across all rounds
      let latestMsg: FollowUpMessage | null = null;
      let latestTime = 0;
      for (const item of sorted) {
        const candidate =
          item.lastMessage ||
          (item.messages?.length ? item.messages[item.messages.length - 1] : null);
        if (candidate) {
          const ts = new Date(candidate.createdAt || 0).getTime();
          if (ts >= latestTime) {
            latestTime = ts;
            latestMsg = candidate;
          }
        }
      }

      groups.push({
        key,
        patientName: latestThread.patientName,
        patientPhone: latestThread.patientPhone,
        threads: sorted,
        latestThread,
        totalMessages,
        lastMessage: latestMsg,
        lastMessageAt: latestMsg?.createdAt || latestThread.lastMessageAt || latestThread.updatedAt,
      });
    });

    return groups.sort((a, b) => {
      const ta = new Date(a.lastMessageAt || 0).getTime();
      const tb = new Date(b.lastMessageAt || 0).getTime();
      return tb - ta;
    });
  }, [threads]);

  // Select first patient automatically when loaded
  useEffect(() => {
    if (groupedConversations.length === 0) return;
    setSelectedPatientKey((prev) => {
      if (prev && groupedConversations.some((g) => g.key === prev)) return prev;
      return groupedConversations[0].key;
    });
  }, [groupedConversations]);

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return groupedConversations;
    return groupedConversations.filter((g) => {
      const lastText = g.lastMessage?.text || '';
      return (
        g.patientName.toLowerCase().includes(q) ||
        lastText.toLowerCase().includes(q) ||
        g.threads.some((t) => t.status.toLowerCase().includes(q))
      );
    });
  }, [groupedConversations, search]);

  const activeGroup = useMemo(
    () => groupedConversations.find((g) => g.key === selectedPatientKey) || null,
    [groupedConversations, selectedPatientKey],
  );

  // Assign stable chronological round labels matching real Follow-Up Rounds (R1 oldest .. Rn newest)
  const roundLabels = useMemo(() => {
    const labels = new Map<string, string>();
    if (!activeGroup) return labels;
    const chronological = [...activeGroup.threads].sort(compareRoundsAsc);
    chronological.forEach((t, idx) => {
      const explicitRound = (t as InboxThread & { roundNumber?: number }).roundNumber;
      labels.set(t.followUpId, `R${typeof explicitRound === 'number' && explicitRound > 0 ? explicitRound : idx + 1}`);
    });
    return labels;
  }, [activeGroup]);

  const targetReplyThread = useMemo(() => {
    if (!activeGroup) return null;
    if (selectedRoundId !== 'all') {
      return activeGroup.threads.find((t) => t.followUpId === selectedRoundId) || activeGroup.latestThread;
    }
    return activeGroup.latestThread;
  }, [activeGroup, selectedRoundId]);

  const visibleMessages = useMemo<TaggedMessage[]>(() => {
    if (!activeGroup) return [];
    const sourceThreads =
      selectedRoundId === 'all'
        ? activeGroup.threads
        : activeGroup.threads.filter((t) => t.followUpId === selectedRoundId);

    const combined: TaggedMessage[] = [];
    for (const t of sourceThreads) {
      const roundLabel = roundLabels.get(t.followUpId) || 'R1';
      for (const msg of t.messages || []) {
        combined.push({
          ...msg,
          followUpId: t.followUpId,
          roundLabel,
          roundStatus: t.status,
        });
      }
    }

    return combined.sort(
      (a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime(),
    );
  }, [activeGroup, selectedRoundId, roundLabels]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeGroup?.key, selectedRoundId, visibleMessages.length]);

  const handleSelectPatient = (key: string) => {
    setSelectedPatientKey(key);
    setSelectedRoundId('all');
    setMobileShowChat(true);
  };

  const handleSendReply = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!targetReplyThread) return;
    const text = replyText.trim();
    if (!text) return;

    try {
      setSending(true);
      const res = await sendDentistMessage(targetReplyThread.followUpId, text);
      setThreads((prev) =>
        prev.map((t) => {
          if (t.followUpId !== targetReplyThread.followUpId) return t;
          const nextMessages = Array.isArray(res?.messages)
            ? res.messages
            : [...(t.messages || []), res.message];
          const lastMsg = nextMessages[nextMessages.length - 1] || res.message;
          return {
            ...t,
            messages: nextMessages,
            messageCount: nextMessages.length,
            lastMessage: lastMsg,
            lastMessageAt: lastMsg?.createdAt || new Date().toISOString(),
          };
        }),
      );
      setReplyText('');
      toast.success('Message sent');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Messages
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            One unified conversation per patient, with a filter for each check-in request.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => loadInbox(true)}
          loading={refreshing}
        >
          <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
          Refresh
        </Button>
      </div>

      {/* Split-Pane Inbox */}
      <div className="grid h-[calc(100vh-200px)] min-h-[520px] grid-cols-1 overflow-hidden rounded-xl border border-border bg-surface lg:grid-cols-[340px_1fr]">
        {/* Left Pane: Patient Conversation List (1 row per patient) */}
        <div
          className={cn(
            'flex flex-col border-r border-border bg-surface',
            mobileShowChat ? 'hidden lg:flex' : 'flex',
          )}
        >
          <div className="border-b border-border p-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                strokeWidth={1.75}
              />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search patients…"
                className="h-9 pl-9 text-xs"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="space-y-3 p-4">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="space-y-2 border-b border-border pb-3 last:border-0">
                    <div className="flex items-center justify-between">
                      <Skeleton className="h-4 w-28" />
                      <Skeleton className="h-3 w-12" />
                    </div>
                    <Skeleton className="h-3 w-full" />
                  </div>
                ))}
              </div>
            ) : filteredGroups.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                <MessageSquareText className="mb-2 h-6 w-6 text-muted-foreground/60" strokeWidth={1.75} />
                <p className="text-sm font-medium text-foreground">No conversations yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {groupedConversations.length === 0
                    ? 'Patient messages will appear here.'
                    : 'No patients match your search.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {filteredGroups.map((group) => {
                  const isActive = group.key === selectedPatientKey;
                  const snippet = group.lastMessage?.text || 'No messages yet';
                  const lastSender = group.lastMessage?.sender;

                  return (
                    <button
                      key={group.key}
                      type="button"
                      onClick={() => handleSelectPatient(group.key)}
                      className={cn(
                        'w-full px-4 py-3 text-left transition-colors',
                        isActive
                          ? 'bg-teal-700/10 dark:bg-teal-500/15'
                          : 'hover:bg-surface-muted/50',
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={cn(
                            'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-semibold',
                            isActive
                              ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950'
                              : 'bg-surface-muted text-foreground',
                          )}
                        >
                          {getInitials(group.patientName)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-medium text-foreground">
                              {group.patientName}
                            </p>
                            <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                              {formatRelativeTime(group.lastMessageAt)}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <StatusBadge status={group.latestThread.status} />
                            {group.threads.length > 1 && (
                              <span className="rounded-md bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">
                                {group.threads.length} requests
                              </span>
                            )}
                            <span className="text-[11px] tabular-nums text-muted-foreground">
                              {group.totalMessages} msg{group.totalMessages === 1 ? '' : 's'}
                            </span>
                          </div>
                          <p className="mt-1 truncate text-xs text-muted-foreground">
                            {lastSender === 'dentist' ? 'You: ' : ''}
                            {snippet}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Pane: Active Chat */}
        <div
          className={cn(
            'flex min-h-0 flex-col bg-surface',
            mobileShowChat ? 'flex' : 'hidden lg:flex',
          )}
        >
          {!activeGroup || !targetReplyThread ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <MessageSquareText className="mb-2.5 h-7 w-7 text-muted-foreground/60" strokeWidth={1.75} />
              <h3 className="text-sm font-semibold text-foreground">Select a conversation</h3>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                Choose a patient on the left to read messages across all requests and reply.
              </p>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="border-b border-border px-4 py-3 sm:px-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setMobileShowChat(false)}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground lg:hidden"
                      aria-label="Back to conversations"
                    >
                      <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-xs font-semibold text-foreground">
                      {getInitials(activeGroup.patientName)}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {activeGroup.patientName}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2">
                        <StatusBadge status={targetReplyThread.status} />
                        {activeGroup.patientPhone && (
                          <span className="hidden text-xs tabular-nums text-muted-foreground sm:inline">
                            {activeGroup.patientPhone}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <Link
                    href={`/follow-ups/${targetReplyThread.followUpId}`}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted"
                  >
                    Open Case
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </Link>
                </div>

                {/* Per-Request / Round Filter Strip */}
                {activeGroup.threads.length > 1 && (
                  <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    <button
                      type="button"
                      onClick={() => setSelectedRoundId('all')}
                      className={cn(
                        'shrink-0 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
                        selectedRoundId === 'all'
                          ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950'
                          : 'border-border bg-background text-muted-foreground hover:bg-surface-muted hover:text-foreground',
                      )}
                    >
                      All Requests ({activeGroup.totalMessages})
                    </button>
                    {activeGroup.threads.map((t) => {
                      const label = roundLabels.get(t.followUpId) || 'R1';
                      const count = t.messages?.length ?? t.messageCount ?? 0;
                      const active = selectedRoundId === t.followUpId;
                      return (
                        <button
                          key={t.followUpId}
                          type="button"
                          onClick={() => setSelectedRoundId(t.followUpId)}
                          className={cn(
                            'inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors tabular-nums',
                            active
                              ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950'
                              : 'border-border bg-background text-muted-foreground hover:bg-surface-muted hover:text-foreground',
                          )}
                        >
                          <span>{label}</span>
                          <span className="opacity-75">· {count}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Message Stream */}
              <div className="flex-1 space-y-3 overflow-y-auto bg-background/50 px-4 py-4 sm:px-6">
                {visibleMessages.length === 0 ? (
                  <p className="py-12 text-center text-xs text-muted-foreground">
                    {selectedRoundId === 'all'
                      ? 'No messages with this patient yet.'
                      : 'No messages for this request yet.'}
                  </p>
                ) : (
                  visibleMessages.map((msg, idx) => {
                    const isDentist = msg.sender === 'dentist';
                    return (
                      <div
                        key={msg._id || `${msg.followUpId}-${idx}-${msg.createdAt}`}
                        className={cn('flex', isDentist ? 'justify-end' : 'justify-start')}
                      >
                        <div
                          className={cn(
                            'max-w-[82%] rounded-xl px-3.5 py-2.5 text-sm sm:max-w-[70%]',
                            isDentist
                              ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950'
                              : 'border border-border bg-surface text-foreground',
                          )}
                        >
                          {msg.audioUrl && (
                            <audio
                              controls
                              preload="metadata"
                              src={getMediaUrl(msg.audioUrl)}
                              className="mb-1.5 h-8 w-56 max-w-full"
                            />
                          )}
                          {msg.text && (
                            <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                          )}
                          <p
                            className={cn(
                              'mt-1 text-[10px] tabular-nums',
                              isDentist
                                ? 'text-teal-50/80 dark:text-slate-950/70'
                                : 'text-muted-foreground',
                            )}
                          >
                            {isDentist ? 'You' : 'Patient'}
                            {activeGroup.threads.length > 1 && selectedRoundId === 'all'
                              ? ` · ${msg.roundLabel}`
                              : ''}{' '}
                            · {formatDate(msg.createdAt, true)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick Replies & Composer */}
              <div className="border-t border-border bg-surface px-4 py-3 sm:px-5">
                <div className="mb-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {QUICK_REPLIES.map((tpl) => (
                    <button
                      key={tpl}
                      type="button"
                      onClick={() => setReplyText(tpl)}
                      className="shrink-0 rounded-full border border-border bg-background px-3 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-teal-600/50 hover:text-foreground dark:hover:border-teal-500/50"
                    >
                      {tpl}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSendReply} className="flex items-center gap-2">
                  <Input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`Reply to ${activeGroup.patientName}${
                      activeGroup.threads.length > 1
                        ? ` (${roundLabels.get(targetReplyThread.followUpId) || 'latest'})`
                        : ''
                    }…`}
                    className="flex-1"
                    disabled={sending}
                  />
                  <Button
                    type="submit"
                    variant="teal"
                    loading={sending}
                    disabled={!replyText.trim()}
                  >
                    <Send className="h-4 w-4" strokeWidth={1.75} />
                    <span className="hidden sm:inline">Send</span>
                  </Button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
