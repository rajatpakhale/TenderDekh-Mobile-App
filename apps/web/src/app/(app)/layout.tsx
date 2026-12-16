'use client';
import { AppShell } from '@/components/AppShell';
import { GuidedTourProvider } from '@/components/tour/GuidedTour';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <GuidedTourProvider>
      <AppShell>{children}</AppShell>
    </GuidedTourProvider>
  );
}
