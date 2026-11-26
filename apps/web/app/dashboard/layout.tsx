import { redirect } from 'next/navigation';
import { DashboardShell } from '@/components/DashboardShell';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  // Note: Auth check will be done via middleware or in the shell component
  // For now, we'll rely on the middleware to handle redirects
  
  return <DashboardShell>{children}</DashboardShell>;
}