import React from 'react';
import { DentistAuthGuard } from '@/components/DentistAuthGuard';
import { DentistShell } from '@/components/DentistShell';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <DentistAuthGuard>
      <DentistShell>{children}</DentistShell>
    </DentistAuthGuard>
  );
}
