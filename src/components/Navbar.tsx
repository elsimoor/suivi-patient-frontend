'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Cloud, Moon, Sun, LayoutDashboard, LogOut } from 'lucide-react';
import { clearDentistSession } from '@/lib/api';
import { useTheme } from './ThemeProvider';
import { cn } from '@/lib/utils';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme, mounted } = useTheme();

  // Hide top legacy navbar inside the dentist sidebar workspace, patient portal, and login routes
  if (
    pathname?.startsWith('/portal') ||
    pathname?.startsWith('/dashboard') ||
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
    <header className="sticky top-0 z-40 border-b border-border/80 bg-surface/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="group flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-teal-500 text-white shadow-soft transition-transform duration-200 group-hover:scale-105">
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 5.5c-1.8-1.6-4.5-1.4-5.7.6-1 1.7-.7 4.2-.2 6.2.4 1.7.7 3.6 1.1 5.4.3 1.2 1.8 1.3 2.3.2l1.2-2.7c.5-1.1 2.1-1.1 2.6 0l1.2 2.7c.5 1.1 2 1 2.3-.2.4-1.8.7-3.7 1.1-5.4.5-2 .8-4.5-.2-6.2-1.2-2-3.9-2.2-5.7-.6Z" />
              </svg>
            </div>
            <div className="flex flex-col leading-tight">
              <div className="flex items-center gap-2">
                <span className="text-[15px] font-semibold tracking-tight text-foreground">
                  Suivi Patient
                </span>
                <span className="hidden items-center gap-1 rounded-full border border-sky-200/80 bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300 sm:inline-flex">
                  <Cloud className="h-3 w-3" />
                  Cloud
                </span>
              </div>
              <span className="text-xs text-muted-foreground">Remote Follow-Up</span>
            </div>
          </Link>

          <nav className="ml-4 hidden items-center gap-1 md:flex">
            <Link
              href="/dashboard"
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                pathname === '/dashboard'
                  ? 'bg-primary-soft text-primary'
                  : 'text-muted-foreground hover:bg-surface-muted hover:text-foreground',
              )}
            >
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground"
          >
            {mounted ? (
              theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-600" />
              )
            ) : (
              <Moon className="h-4 w-4 opacity-50" />
            )}
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-muted-foreground transition-colors hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 dark:hover:border-rose-900"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
