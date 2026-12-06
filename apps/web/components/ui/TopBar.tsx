
'use client';

import Link from 'next/link';
import { Inbox, Menu } from 'lucide-react';
import { useAuth } from '@/lib/auth_context';

interface TopBarProps {
  onMenuClick: () => void;
}

export function TopBar({ onMenuClick }: TopBarProps) {
  const { user } = useAuth();

  const email = user?.email ?? '';
  const initial = email.charAt(0).toUpperCase() || 'U';

  return (
    <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center border-b border-line bg-white/95 backdrop-blur-sm">
      <div className="flex w-full items-center justify-between gap-4 px-4 md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Toggle folders"
            className="flex size-9 shrink-0 items-center justify-center rounded-control text-[#858B80] transition-colors duration-150 hover:bg-white-muted hover:text-[#263B32] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest md:hidden"
          >
            <Menu size={19} strokeWidth={1.8} aria-hidden="true" />
          </button>

          <Link
            href="/dashboard"
            aria-label="Inbox Copilot home"
            className="group flex items-center gap-2.5 rounded-control px-1.5 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-control bg-ink text-surface transition-opacity duration-150 group-hover:opacity-85">
              <Inbox size={17} strokeWidth={1.7} aria-hidden="true" />
            </span>

            <span className="hidden text-base font-semibold tracking-tight text-[#263B32] sm:inline">
              Inbox Copilot
            </span>
          </Link>
        </div>

        {user && (
          <div className="flex shrink-0 items-center">
            <div className="group relative">
              <Link
                href="/dashboard/settings"
                aria-label={`Open settings for ${email}`}
                title={email}
                className="flex size-8 items-center justify-center rounded-full border border-line bg-sage text-sm font-semibold text-[#354F42] shadow-sm ring-2 ring-surface transition-all duration-150 hover:scale-105 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2"
              >
                {initial}
              </Link>

              <span
                role="tooltip"
                className="pointer-events-none absolute right-0 top-full z-50 mt-3 whitespace-nowrap rounded-control border border-line bg-white px-3 py-2 text-xs font-medium text-[#263B32] opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
              >
                {email}
              </span>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
