'use client';

import Link from 'next/link';
import { Settings, Inbox } from 'lucide-react';
import { useAuth } from '@/lib/auth_context';

interface TopBarProps {
  onMenuClick: () => void;
}

export function TopBar({ onMenuClick }: TopBarProps) {
  const { user } = useAuth();

  const email = user?.email ?? '';
  const initial = email.charAt(0).toUpperCase() || 'U';

  return (
    <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center border-b border-line bg-surface/95 backdrop-blur-sm">
      <div className="flex w-full items-center justify-between gap-4 px-4 md:px-6">
        <div className="flex items-center gap-2">
          <button
            onClick={onMenuClick}
            aria-label="Toggle folders"
            className="md:hidden size-9 rounded-control text-muted hover:bg-surface-muted hover:text-ink focus-visible:ring-2 focus-visible:ring-forest"
          >
            ☰
          </button>

          <Link
            href="/dashboard"
            aria-label="Inbox Copilot home"
            className="flex items-center gap-2.5 rounded-control px-1.5 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
          >
            <span className="flex size-8 items-center justify-center rounded-control bg-ink text-surface">
              <Inbox className="size-[17px]" strokeWidth={1.7} aria-hidden="true" />
            </span>
            <span className="hidden text-base font-semibold tracking-tight text-ink sm:inline">
              Inbox Copilot
            </span>
          </Link>
        </div>

        {user && (
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/dashboard/settings"
              className="hidden items-center gap-2.5 sm:flex hover:opacity-80 transition-opacity"
            >
              <span
                aria-hidden="true"
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sage text-sm font-semibold text-forest"
              >
                {initial}
              </span>
              <div className="min-w-0 flex flex-col justify-center h-8">
                <p className="max-w-[200px] truncate text-sm font-medium text-ink leading-tight">
                  {email}
                </p>
                <p className="text-xs text-muted leading-tight">Settings</p>
              </div>
            </Link>

            <Link
              href="/dashboard/settings"
              aria-label="Settings"
              title="Settings"
              className="flex size-9 items-center justify-center rounded-control text-muted transition-colors duration-150 hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
            >
              <Settings className="size-[18px]" strokeWidth={1.7} aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}