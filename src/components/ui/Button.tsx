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
        'bg-primary text-primary-foreground hover:bg-primary-hover shadow-xs border border-transparent',
      teal:
        'bg-primary text-primary-foreground hover:bg-primary-hover shadow-xs border border-transparent',
      amber:
        'bg-[#B45309] text-white hover:bg-[#92400E] shadow-xs border border-transparent dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400',
      secondary:
        'bg-surface-muted text-foreground hover:bg-slate-200/80 dark:hover:bg-slate-700/80 border border-border',
      outline:
        'bg-surface text-foreground border border-border hover:bg-surface-muted hover:border-border-strong',
      ghost:
        'bg-transparent text-muted-foreground hover:bg-surface-muted hover:text-foreground',
      danger:
        'bg-[#B91C1C] text-white hover:bg-[#991B1B] shadow-xs border border-transparent dark:bg-red-600 dark:hover:bg-red-500',
    };

    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      sm: 'h-8 px-3 text-xs rounded-md gap-1.5',
      md: 'h-9 px-3.5 text-sm rounded-lg gap-2',
      lg: 'h-10 px-4 text-sm font-medium rounded-lg gap-2',
      icon: 'h-9 w-9 rounded-lg p-0',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50',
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
