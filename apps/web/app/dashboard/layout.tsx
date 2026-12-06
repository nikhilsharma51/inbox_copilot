import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { ThreadsProvider } from '@/contexts/ThreadsContext';

export const instant = false;

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <ThreadsProvider>
      <DashboardShell>{children}</DashboardShell>
    </ThreadsProvider>
  );
}