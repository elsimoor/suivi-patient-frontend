import * as React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'sky' | 'teal' | 'amber' | 'emerald' | 'rose' | 'outline';
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  const variants: Record<NonNullable<BadgeProps['variant']>, string> = {
    default: 'bg-surface-muted text-foreground border-border',
    sky: 'bg-[#F0F9FF] text-[#0369A1] border-[#BAE6FD] dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60',
    teal: 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4] dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800/60',
    amber:
      'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A] dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60',
    emerald:
      'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0] dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60',
    rose: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA] dark:bg-red-950/40 dark:text-red-300 dark:border-red-800/60',
    outline: 'bg-transparent text-muted-foreground border-border',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4 whitespace-nowrap',
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
