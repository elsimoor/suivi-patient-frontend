import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date?: string | Date | null, withTime = false): string {
  if (!date) return '—';
  const d = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return '—';
  if (withTime) {
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRelativeTime(date?: string | Date | null): string {
  if (!date) return '';
  const d = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return '';
  const diffMs = Date.now() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(d);
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function buildMagicPortalUrl(magicToken?: string, magicLink?: string): string {
  if (magicLink && /^https?:\/\//i.test(magicLink)) {
    return magicLink;
  }
  if (!magicToken) return '';
  if (typeof window !== 'undefined') {
    return `${window.location.origin}/portal/${magicToken}`;
  }
  return `/portal/${magicToken}`;
}

export function buildWhatsAppUrl(phone: string | undefined, patientName: string, link: string): string {
  const digits = (phone || '').replace(/[^\d+]/g, '').replace(/^\+/, '');
  const message = `Hello ${patientName}, please share your dental follow-up photos using this secure link: ${link}`;
  const encoded = encodeURIComponent(message);
  return digits ? `https://wa.me/${digits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function buildSmsUrl(phone: string | undefined, patientName: string, link: string): string {
  const cleaned = (phone || '').replace(/[^\d+]/g, '');
  const message = `Hello ${patientName}, please complete your dental follow-up here: ${link}`;
  return `sms:${cleaned}?body=${encodeURIComponent(message)}`;
}

export function getPainMeta(level?: number | null): {
  label: string;
  shortLabel: string;
  colorClass: string;
  bgClass: string;
  borderClass: string;
  emoji: string;
} {
  if (!level || level <= 0) {
    return {
      label: 'Not reported',
      shortLabel: '—',
      colorClass: 'text-slate-500 dark:text-slate-400',
      bgClass: 'bg-slate-100 dark:bg-slate-800',
      borderClass: 'border-slate-200 dark:border-slate-700',
      emoji: '•',
    };
  }
  if (level <= 2) {
    return {
      label: level === 1 ? 'No pain' : 'Minimal discomfort',
      shortLabel: `${level}/10`,
      colorClass: 'text-emerald-700 dark:text-emerald-300',
      bgClass: 'bg-emerald-50 dark:bg-emerald-950/50',
      borderClass: 'border-emerald-200 dark:border-emerald-800/70',
      emoji: '😊',
    };
  }
  if (level <= 4) {
    return {
      label: 'Mild discomfort',
      shortLabel: `${level}/10`,
      colorClass: 'text-teal-700 dark:text-teal-300',
      bgClass: 'bg-teal-50 dark:bg-teal-950/50',
      borderClass: 'border-teal-200 dark:border-teal-800/70',
      emoji: '🙂',
    };
  }
  if (level <= 6) {
    return {
      label: 'Moderate pain',
      shortLabel: `${level}/10`,
      colorClass: 'text-amber-700 dark:text-amber-300',
      bgClass: 'bg-amber-50 dark:bg-amber-950/50',
      borderClass: 'border-amber-200 dark:border-amber-800/70',
      emoji: '😐',
    };
  }
  if (level <= 8) {
    return {
      label: 'Significant pain',
      shortLabel: `${level}/10`,
      colorClass: 'text-orange-700 dark:text-orange-300',
      bgClass: 'bg-orange-50 dark:bg-orange-950/50',
      borderClass: 'border-orange-200 dark:border-orange-800/70',
      emoji: '😣',
    };
  }
  return {
    label: 'Severe pain',
    shortLabel: `${level}/10`,
    colorClass: 'text-rose-700 dark:text-rose-300',
    bgClass: 'bg-rose-50 dark:bg-rose-950/50',
    borderClass: 'border-rose-200 dark:border-rose-800/70',
    emoji: '😖',
  };
}
