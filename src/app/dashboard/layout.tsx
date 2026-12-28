import React from 'react';
import { DentistAuthGuard } from '@/components/DentistAuthGuard';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <DentistAuthGuard>{children}</DentistAuthGuard>;
}
