'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import {
  clearDentistSession,
  getDentistMe,
  getDentistSessionToken,
} from '@/lib/api';

export function DentistAuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    let active = true;
    async function verify() {
      const token = getDentistSessionToken();
      if (!token) {
        router.replace('/login');
        return;
      }
      try {
        await getDentistMe();
        if (active) setVerified(true);
      } catch {
        clearDentistSession();
        router.replace('/login');
      }
    }
    void verify();
    return () => {
      active = false;
    };
  }, [router]);

  if (!verified) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-3 px-4 text-center">
        <Loader2 className="h-6 w-6 animate-spin text-teal-700 dark:text-teal-400" strokeWidth={1.75} />
        <p className="text-sm text-muted-foreground">Verifying session…</p>
      </div>
    );
  }

  return <>{children}</>;
}
