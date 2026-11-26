'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth_context';
import { TopBar } from '@/components/TopBar';
import { Sidebar } from '@/components/Sidebar';
import { MobileDrawer } from '@/components/MobileDrawer';
import { Spinner } from '@/components/ui';

interface DashboardShellProps {
  children: React.ReactNode;
}

export function DashboardShell({ children }: DashboardShellProps) {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-paper">
        <div className="flex flex-col items-center gap-4">
          <Spinner size="lg" />
          <p className="text-sm text-ink-soft">Loading your inbox...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="flex flex-col h-screen bg-paper">
      <TopBar onMenuClick={() => setIsDrawerOpen(!isDrawerOpen)} />

      <div className="flex flex-1 overflow-hidden">
        <aside className={`hidden md:flex md:flex-col border-r border-line bg-surface transition-all duration-300 ${
          isSidebarCollapsed ? 'md:w-20' : 'md:w-64'
        }`}>
          <div className="flex items-center justify-end p-3 border-b border-line">
            <button
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="p-1.5 hover:bg-surface-muted rounded-control transition-colors"
              aria-label="Toggle sidebar"
            >
              {isSidebarCollapsed ? '→' : '←'}
            </button>
          </div>
          {!isSidebarCollapsed && <Sidebar />}
        </aside>

        <MobileDrawer
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
        />

        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
