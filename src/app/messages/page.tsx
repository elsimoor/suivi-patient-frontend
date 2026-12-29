'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  ArrowLeft,
  ArrowRight,
  MessageSquareText,
  RefreshCw,
  Search,
  Send,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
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
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Header */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-teal-200/80 bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-700 dark:border-teal-800/70 dark:bg-teal-950/60 dark:text-teal-300">
            <MessageSquareText className="h-3 w-3" />
            Unified Clinical Inbox
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Messages
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Communicate directly with patients across all active follow-up cases.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => loadInbox(true)}
          loading={refreshing}
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Split-Pane Messaging Studio */}
      <Card className="grid h-[calc(100vh-220px)] min-h-[540px] grid-cols-1 overflow-hidden p-0 dark:bg-slate-900 lg:grid-cols-[360px_1fr]">
        {/* Left Pane: Thread List */}
        <div
          className={cn(
            'flex flex-col border-r border-border/80 bg-slate-50/50 dark:bg-slate-950/40',
            mobileShowChat ? 'hidden lg:flex' : 'flex',
          )}
        >
          <div className="border-b border-border/80 p-3.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search conversations..."
                className="h-9 bg-white pl-9 text-xs dark:bg-slate-900"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="space-y-3 p-4">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="space-y-2 rounded-xl border border-border/60 p-3">
                    <div className="flex items-center justify-between">
                      <Skeleton className="h-4 w-28" />
                      <Skeleton className="h-4 w-16 rounded-full" />
                    </div>
                    <Skeleton className="h-3 w-full" />
                  </div>
                ))}
              </div>
            ) : filteredThreads.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                <MessageSquareText className="mb-2 h-8 w-8 text-muted-foreground/50" />
                <p className="text-sm font-semibold text-foreground">No conversations yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {threads.length === 0
                    ? 'When you or a patient sends a message on a follow-up, it will appear here.'
                    : 'No threads match your search.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border/60">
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
                        'w-full px-4 py-3.5 text-left transition-colors',
                        isActive
                          ? 'bg-sky-50/90 dark:bg-sky-950/40'
                          : 'hover:bg-white dark:hover:bg-slate-900/70',
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={cn(
                            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white shadow-sm',
                            isActive
                              ? 'bg-gradient-to-br from-sky-600 to-teal-500'
                              : 'bg-slate-400 dark:bg-slate-700',
                          )}
                        >
                          {getInitials(thread.patientName)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-semibold text-foreground">
                              {thread.patientName}
                            </p>
                            <span className="shrink-0 text-[10px] text-muted-foreground">
                              {formatRelativeTime(thread.lastMessageAt || thread.updatedAt)}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center gap-1.5">
                            <StatusBadge status={thread.status} />
                            <span className="rounded-full bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              {thread.messageCount}
                            </span>
                          </div>
                          <p className="mt-1.5 truncate text-xs text-muted-foreground">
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
            'flex min-h-0 flex-col bg-white dark:bg-slate-900',
            mobileShowChat ? 'flex' : 'hidden lg:flex',
          )}
        >
          {!activeThread ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
                <MessageSquareText className="h-7 w-7" />
              </div>
              <h3 className="text-base font-semibold text-foreground">Select a conversation</h3>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Pick a patient thread on the left to review history, use quick replies, or jump straight into their case.
              </p>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="flex items-center justify-between gap-3 border-b border-border/80 px-4 py-3.5 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setMobileShowChat(false)}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground lg:hidden"
                    aria-label="Back to threads"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-teal-500 text-xs font-bold text-white">
                    {getInitials(activeThread.patientName)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {activeThread.patientName}
                    </p>
                    <div className="mt-0.5 flex items-center gap-2">
                      <StatusBadge status={activeThread.status} />
                      {activeThread.patientPhone && (
                        <span className="hidden text-xs text-muted-foreground sm:inline">
                          {activeThread.patientPhone}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <Link
                  href={`/follow-ups/${activeThread.followUpId}`}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-sky-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                >
                  Open Case
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {/* Message Stream */}
              <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/40 px-4 py-4 dark:bg-slate-950/30 sm:px-6">
                {(activeThread.messages || []).length === 0 ? (
                  <p className="py-12 text-center text-xs text-muted-foreground">
                    No messages in this thread yet. Send a quick update below.
                  </p>
                ) : (
                  activeThread.messages.map((msg, idx) => {
                    const isDentist = msg.sender === 'dentist';
                    return (
                      <motion.div
                        key={msg._id || `${idx}-${msg.createdAt}`}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.16 }}
                        className={cn('flex', isDentist ? 'justify-end' : 'justify-start')}
                      >
                        <div
                          className={cn(
                            'max-w-[82%] rounded-2xl px-4 py-2.5 text-sm shadow-sm sm:max-w-[70%]',
                            isDentist
                              ? 'rounded-br-md bg-gradient-to-br from-sky-600 to-teal-500 text-white'
                              : 'rounded-bl-md border border-border bg-white text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100',
                          )}
                        >
                          <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                          <p
                            className={cn(
                              'mt-1 text-[10px]',
                              isDentist ? 'text-sky-100/85' : 'text-muted-foreground',
                            )}
                          >
                            {isDentist ? 'Dentist' : 'Patient'} · {formatDate(msg.createdAt, true)}
                          </p>
                        </div>
                      </motion.div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick Templates & Composer */}
              <div className="border-t border-border/80 bg-white px-4 py-3 dark:bg-slate-900 sm:px-5">
                <div className="mb-2.5 flex items-center gap-1.5 overflow-x-auto pb-1">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                  {QUICK_REPLIES.map((tpl) => (
                    <button
                      key={tpl}
                      type="button"
                      onClick={() => setReplyText(tpl)}
                      className="shrink-0 rounded-full border border-teal-200/80 bg-teal-50/70 px-3 py-1 text-[11px] font-medium text-teal-800 transition-colors hover:bg-teal-100 dark:border-teal-800/70 dark:bg-teal-950/50 dark:text-teal-300 dark:hover:bg-teal-900/60"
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
                    className="flex-1 dark:bg-slate-950"
                    disabled={sending}
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    loading={sending}
                    disabled={!replyText.trim()}
                  >
                    <Send className="h-4 w-4" />
                    <span className="hidden sm:inline">Send</span>
                  </Button>
                </form>
              </div>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
