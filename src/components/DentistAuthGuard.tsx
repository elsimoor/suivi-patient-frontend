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
        <Loader2 className="h-7 w-7 animate-spin text-sky-600 dark:text-sky-400" />
        <p className="text-sm text-muted-foreground">Verifying dentist access…</p>
      </div>
    );
  }

  return <>{children}</>;
}
