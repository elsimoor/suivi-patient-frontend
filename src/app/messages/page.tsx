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
import { getMessagesInbox, sendDentistMessage } from '@/lib/api';
import type { InboxThread } from '@/lib/types';
import { cn, formatDate, formatRelativeTime } from '@/lib/utils';

const QUICK_REPLIES = [
  'Looks healing well!',
  'Please retake in brighter light',
  'Call the clinic if pain increases',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function MessagesPage() {
  const [threads, setThreads] = useState<InboxThread[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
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
      setSelectedId((prev) => {
        if (prev && list.some((t) => t.followUpId === prev)) return prev;
        return list.length > 0 ? list[0].followUpId : null;
      });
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

  const filteredThreads = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter((t) => {
      const lastText = t.lastMessage?.text || '';
      return (
        t.patientName.toLowerCase().includes(q) ||
        lastText.toLowerCase().includes(q) ||
        t.status.toLowerCase().includes(q)
      );
    });
  }, [threads, search]);

  const activeThread = useMemo(
    () => threads.find((t) => t.followUpId === selectedId) || null,
    [threads, selectedId],
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.followUpId, activeThread?.messages?.length]);

  const handleSelectThread = (id: string) => {
    setSelectedId(id);
    setMobileShowChat(true);
  };

  const handleSendReply = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeThread) return;
    const text = replyText.trim();
    if (!text) return;

    try {
      setSending(true);
      const res = await sendDentistMessage(activeThread.followUpId, text);
      setThreads((prev) =>
        prev.map((t) => {
          if (t.followUpId !== activeThread.followUpId) return t;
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
            Direct patient conversations linked to follow-up cases.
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
        {/* Left Pane: Thread List */}
        <div
          className={cn(
            'flex flex-col border-r border-border bg-surface',
            mobileShowChat ? 'hidden lg:flex' : 'flex',
          )}
        >
          <div className="border-b border-border p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.75} />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search conversations…"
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
            ) : filteredThreads.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                <MessageSquareText className="mb-2 h-6 w-6 text-muted-foreground/60" strokeWidth={1.75} />
                <p className="text-sm font-medium text-foreground">No conversations yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {threads.length === 0
                    ? 'Patient messages will appear here.'
                    : 'No threads match your search.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {filteredThreads.map((thread) => {
                  const isActive = thread.followUpId === selectedId;
                  const snippet =
                    thread.lastMessage?.text ||
                    (thread.messages?.length
                      ? thread.messages[thread.messages.length - 1].text
                      : 'No messages yet');
                  const lastSender = thread.lastMessage?.sender;

                  return (
                    <button
                      key={thread.followUpId}
                      type="button"
                      onClick={() => handleSelectThread(thread.followUpId)}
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
                          {getInitials(thread.patientName)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-medium text-foreground">
                              {thread.patientName}
                            </p>
                            <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                              {formatRelativeTime(thread.lastMessageAt || thread.updatedAt)}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center gap-2">
                            <StatusBadge status={thread.status} />
                            <span className="text-[11px] tabular-nums text-muted-foreground">
                              {thread.messageCount}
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
          {!activeThread ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <MessageSquareText className="mb-2.5 h-7 w-7 text-muted-foreground/60" strokeWidth={1.75} />
              <h3 className="text-sm font-semibold text-foreground">Select a conversation</h3>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                Choose a patient thread on the left to read messages and reply.
              </p>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setMobileShowChat(false)}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground lg:hidden"
                    aria-label="Back to threads"
                  >
                    <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-xs font-semibold text-foreground">
                    {getInitials(activeThread.patientName)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {activeThread.patientName}
                    </p>
                    <div className="mt-0.5 flex items-center gap-2">
                      <StatusBadge status={activeThread.status} />
                      {activeThread.patientPhone && (
                        <span className="hidden text-xs tabular-nums text-muted-foreground sm:inline">
                          {activeThread.patientPhone}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <Link
                  href={`/follow-ups/${activeThread.followUpId}`}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted"
                >
                  Open Case
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              </div>

              {/* Message Stream */}
              <div className="flex-1 space-y-3 overflow-y-auto bg-background/50 px-4 py-4 sm:px-6">
                {(activeThread.messages || []).length === 0 ? (
                  <p className="py-12 text-center text-xs text-muted-foreground">
                    No messages in this thread yet.
                  </p>
                ) : (
                  activeThread.messages.map((msg, idx) => {
                    const isDentist = msg.sender === 'dentist';
                    return (
                      <div
                        key={msg._id || `${idx}-${msg.createdAt}`}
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
                          <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                          <p
                            className={cn(
                              'mt-1 text-[10px] tabular-nums',
                              isDentist ? 'text-teal-50/80 dark:text-slate-950/70' : 'text-muted-foreground',
                            )}
                          >
                            {isDentist ? 'You' : 'Patient'} · {formatDate(msg.createdAt, true)}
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
                    placeholder={`Reply to ${activeThread.patientName}…`}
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
