'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, LogOut, Moon, Sun } from 'lucide-react';
import { clearDentistSession } from '@/lib/api';
import { useTheme } from './ThemeProvider';
import { cn } from '@/lib/utils';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme, mounted } = useTheme();

  if (
    pathname?.startsWith('/portal') ||
    pathname?.startsWith('/dashboard') ||
    pathname?.startsWith('/analytics') ||
    pathname?.startsWith('/patients') ||
    pathname?.startsWith('/messages') ||
    pathname?.startsWith('/settings') ||
    pathname?.startsWith('/follow-ups') ||
    pathname === '/login'
  ) {
    return null;
  }

  const handleSignOut = () => {
    clearDentistSession();
    router.replace('/login');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950">
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 5.5c-1.8-1.6-4.5-1.4-5.7.6-1 1.7-.7 4.2-.2 6.2.4 1.7.7 3.6 1.1 5.4.3 1.2 1.8 1.3 2.3.2l1.2-2.7c.5-1.1 2.1-1.1 2.6 0l1.2 2.7c.5 1.1 2 1 2.3-.2.4-1.8.7-3.7 1.1-5.4.5-2 .8-4.5-.2-6.2-1.2-2-3.9-2.2-5.7-.6Z" />
              </svg>
            </div>
            <span className="text-sm font-semibold tracking-tight text-foreground">
              Suivi Patient
            </span>
          </Link>

          <nav className="ml-2 hidden items-center gap-1 md:flex">
            <Link
              href="/dashboard"
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                pathname === '/dashboard'
                  ? 'bg-teal-700/10 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300'
                  : 'text-muted-foreground hover:bg-surface-muted hover:text-foreground',
              )}
            >
              <LayoutDashboard className="h-4 w-4" strokeWidth={1.75} />
              Follow-Ups
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground"
          >
            {mounted ? (
              theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" strokeWidth={1.75} />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.75} />
              )
            ) : (
              <Moon className="h-4 w-4 opacity-50" strokeWidth={1.75} />
            )}
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:hover:border-rose-900/70 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
