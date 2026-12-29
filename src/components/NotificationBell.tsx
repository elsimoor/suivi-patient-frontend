'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  Camera,
  CheckCheck,
  CheckCircle2,
  MessageSquareText,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  getDentistNotifications,
  getPatientNotifications,
  markDentistNotificationsRead,
  markPatientNotificationsRead,
} from '@/lib/api';
import type { AppNotification, NotificationType } from '@/lib/types';
import { cn } from '@/lib/utils';

interface NotificationBellProps {
  role: 'dentist' | 'patient';
  placement?: 'bottom-right' | 'bottom-left';
  className?: string;
}

const POLL_INTERVAL_MS = 15000;

function formatRelativeTime(dateInput?: string): string {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function getTypeStyle(type: NotificationType): {
  icon: React.ElementType;
  bgClass: string;
  iconClass: string;
} {
  switch (type) {
    case 'submission':
      return {
        icon: Camera,
        bgClass: 'bg-teal-100 dark:bg-teal-950/70',
        iconClass: 'text-teal-700 dark:text-teal-300',
      };
    case 'message':
      return {
        icon: MessageSquareText,
        bgClass: 'bg-sky-100 dark:bg-sky-950/70',
        iconClass: 'text-sky-700 dark:text-sky-300',
      };
    case 'retake':
      return {
        icon: RotateCcw,
        bgClass: 'bg-amber-100 dark:bg-amber-950/70',
        iconClass: 'text-amber-700 dark:text-amber-300',
      };
    case 'completed':
      return {
        icon: CheckCircle2,
        bgClass: 'bg-emerald-100 dark:bg-emerald-950/70',
        iconClass: 'text-emerald-700 dark:text-emerald-300',
      };
    case 'new_request':
    default:
      return {
        icon: Sparkles,
        bgClass: 'bg-indigo-100 dark:bg-indigo-950/70',
        iconClass: 'text-indigo-700 dark:text-indigo-300',
      };
  }
}

export function NotificationBell({
  role,
  placement = 'bottom-right',
  className,
}: NotificationBellProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [markingAll, setMarkingAll] = useState(false);

  const fetchNotifications = useCallback(async () => {
    try {
      const data =
        role === 'dentist'
          ? await getDentistNotifications()
          : await getPatientNotifications();
      setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
      setUnreadCount(typeof data.unreadCount === 'number' ? data.unreadCount : 0);
    } catch {
      // Fail silently during background polling
    }
  }, [role]);

  useEffect(() => {
    fetchNotifications();

    const interval = window.setInterval(fetchNotifications, POLL_INTERVAL_MS);
    const handleFocus = () => {
      fetchNotifications();
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, [fetchNotifications]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleMarkAllRead = async () => {
    if (markingAll || unreadCount === 0) return;
    try {
      setMarkingAll(true);
      const res =
        role === 'dentist'
          ? await markDentistNotificationsRead()
          : await markPatientNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(typeof res.unreadCount === 'number' ? res.unreadCount : 0);
    } catch {
      // ignore
    } finally {
      setMarkingAll(false);
    }
  };

  const handleNotificationClick = async (item: AppNotification) => {
    const id = item._id || item.id;
    if (!item.read && id) {
      setNotifications((prev) =>
        prev.map((n) => ((n._id || n.id) === id ? { ...n, read: true } : n)),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      try {
        const res =
          role === 'dentist'
            ? await markDentistNotificationsRead(id)
            : await markPatientNotificationsRead(id);
        if (typeof res.unreadCount === 'number') {
          setUnreadCount(res.unreadCount);
        }
      } catch {
        // ignore
      }
    }

    setOpen(false);

    if (role === 'dentist') {
      if (item.followUpId) {
        router.push(`/follow-ups/${item.followUpId}`);
      }
    } else {
      if (item.type === 'message') {
        router.push('/portal/dashboard?view=messages');
      } else if (item.magicToken) {
        router.push(`/portal/${item.magicToken}`);
      } else {
        router.push('/portal/dashboard');
      }
    }
  };

  const badgeLabel = unreadCount > 9 ? '9+' : String(unreadCount);

  return (
    <div ref={containerRef} className={cn('relative inline-flex', className)}>
      <button
        type="button"
        onClick={() => {
          setOpen((prev) => {
            const next = !prev;
            if (next) fetchNotifications();
            return next;
          });
        }}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        aria-expanded={open}
        className={cn(
          'relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700/80',
          open && 'ring-2 ring-sky-500/30 border-sky-400 dark:border-sky-500',
        )}
      >
        <Bell className={cn('h-4 w-4', unreadCount > 0 && 'text-sky-600 dark:text-sky-400')} />

        {unreadCount > 0 && (
          <motion.span
            key={unreadCount}
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="absolute -right-1.5 -top-1.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white shadow-sm ring-2 ring-white dark:ring-slate-900"
          >
            {badgeLabel}
          </motion.span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            role="dialog"
            aria-label="Notification center"
            className={cn(
              'fixed inset-x-3 top-16 z-50 w-auto overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700/80 dark:bg-slate-900 sm:absolute sm:inset-x-auto sm:top-full sm:mt-2 sm:w-80',
              placement === 'bottom-right' ? 'sm:right-0' : 'sm:left-0',
            )}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200/80 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Notifications
                </h3>
                {unreadCount > 0 && (
                  <span className="inline-flex items-center rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-sky-950/80 dark:text-sky-300">
                    {unreadCount} new
                  </span>
                )}
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  disabled={markingAll}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-sky-600 transition-colors hover:bg-sky-50 disabled:opacity-50 dark:text-sky-400 dark:hover:bg-sky-950/60"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark all read
                </button>
              )}
            </div>

            {/* List */}
            <div className="max-h-[340px] divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800/80">
              {notifications.length === 0 ? (
                <div className="px-6 py-10 text-center">
                  <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                    <Bell className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    All caught up
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    New updates and messages will appear here.
                  </p>
                </div>
              ) : (
                notifications.map((item, idx) => {
                  const key = item._id || item.id || String(idx);
                  const style = getTypeStyle(item.type);
                  const Icon = style.icon;
                  const description = item.body || item.message;

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleNotificationClick(item)}
                      className={cn(
                        'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60',
                        !item.read && 'bg-sky-50/45 dark:bg-sky-950/25',
                      )}
                    >
                      <div
                        className={cn(
                          'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl',
                          style.bgClass,
                          style.iconClass,
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p
                            className={cn(
                              'truncate text-xs leading-snug',
                              item.read
                                ? 'font-medium text-slate-700 dark:text-slate-300'
                                : 'font-semibold text-slate-900 dark:text-white',
                            )}
                          >
                            {item.title}
                          </p>
                          {!item.read && (
                            <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-sky-500" />
                          )}
                        </div>
                        {description && (
                          <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                            {description}
                          </p>
                        )}
                        <p className="mt-1 text-[10px] font-medium text-slate-400 dark:text-slate-500">
                          {formatRelativeTime(item.createdAt)}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
