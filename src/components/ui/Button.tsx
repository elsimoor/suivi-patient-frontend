'use client';

import * as React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'teal' | 'secondary' | 'ghost' | 'danger' | 'amber' | 'outline';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading = false, disabled, children, ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
      primary:
        'bg-sky-600 text-white hover:bg-sky-700 active:bg-sky-800 shadow-sm dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400',
      teal:
        'bg-teal-600 text-white hover:bg-teal-700 active:bg-teal-800 shadow-sm dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400',
      amber:
        'bg-amber-500 text-white hover:bg-amber-600 active:bg-amber-700 shadow-sm dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400',
      secondary:
        'bg-surface-muted text-foreground hover:bg-slate-200/80 dark:hover:bg-slate-700/80 border border-border/70',
      outline:
        'bg-surface text-foreground border border-border hover:bg-surface-muted',
      ghost:
        'bg-transparent text-muted-foreground hover:bg-surface-muted hover:text-foreground',
      danger:
        'bg-rose-600 text-white hover:bg-rose-700 active:bg-rose-800 shadow-sm dark:bg-rose-500 dark:hover:bg-rose-400',
    };

    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
      md: 'h-10 px-4 text-sm rounded-xl gap-2',
      lg: 'h-12 px-5 text-sm font-semibold rounded-xl gap-2',
      icon: 'h-9 w-9 rounded-xl p-0',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-55',
          variants[variant],
          sizes[size],
          className,
        )}
        {...props}
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
        {children}
      </button>
    );
  },
);
Button.displayName = 'Button';
