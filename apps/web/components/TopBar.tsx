
'use client';

import { useState } from 'react';
import { useAuth } from '@/lib/auth_context';
import Link from 'next/link';
import {
  Menu,
  Settings,
  LogOut,
  LoaderCircle,
  Inbox,
} from 'lucide-react';

interface TopBarProps {
  onMenuClick: () => void;
}

export function TopBar({ onMenuClick }: TopBarProps) {
  const { user, logout, isLoading } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (isLoggingOut || isLoading) return;

    setIsLoggingOut(true);

    try {
      await logout();
    } catch (error) {
      console.error('Logout failed:', error);
      setIsLoggingOut(false);
    }
  };

  const email = user?.email ?? '';
  const initial = email.charAt(0).toUpperCase() || 'U';

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-[#E5E3D9] bg-[#F7F6F0]/95 backdrop-blur-sm">
      <div className="flex h-full items-center justify-between px-5 md:px-8">

        {/* Brand */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-[#657467] transition-colors duration-150 hover:bg-[#EEEFE7] hover:text-[#263B32] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#354F42] md:hidden"
            aria-label="Open navigation menu"
          >
            <Menu size={20} strokeWidth={1.7} />
          </button>

          <Link
            href="/dashboard"
            className="group flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#354F42]"
            aria-label="Inbox Copilot home"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#263B32] text-[#F7F6F0] transition-colors duration-200 group-hover:bg-[#354F42]">
              <Inbox size={19} strokeWidth={1.7} />
            </div>

            <span className="hidden text-[19px] font-semibold tracking-[-1px] text-[#263B32] sm:inline">
              inbox<span className="font-normal text-[#9B9D8D]">copilot</span>
            </span>
          </Link>
        </div>

        {/* Account controls */}
        {user && (
          <div className="ml-auto flex items-center gap-2 sm:gap-4">

            {/* Connected account */}
            <div className="hidden min-w-0 items-center gap-2.5 sm:flex">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#DCE6D9] bg-[#E9EDE4] text-xs font-semibold text-[#354F42]">
                {initial}
              </div>

              <div className="min-w-0">
                <p className="max-w-[180px] truncate text-[12px] font-medium text-[#354237]">
                  {email}
                </p>
                <p className="mt-0.5 text-[10px] text-[#92968A]">
                  Connected account
                </p>
              </div>
            </div>

            {/* Settings */}
            <Link
              href="/dashboard/settings"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-[#858B80] transition-colors duration-150 hover:bg-[#EEEFE8] hover:text-[#263B32] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#354F42]"
              title="Settings"
              aria-label="Settings"
            >
              <Settings size={18} strokeWidth={1.7} />
            </Link>

            {/* Sign out */}
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoading || isLoggingOut}
              className="flex h-10 items-center gap-2 rounded-lg border border-[#E5E3D9] bg-[#FFFDF8] px-3 sm:px-3.5 text-[12px] font-medium text-[#52645A] transition-colors duration-150 hover:border-[#D5D8CC] hover:bg-[#F0EFE8] hover:text-[#263B32] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#354F42] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoggingOut ? (
                <LoaderCircle size={15} className="animate-spin" />
              ) : (
                <LogOut size={15} strokeWidth={1.7} />
              )}

              <span className="hidden sm:inline">
                {isLoggingOut ? 'Signing out...' : 'Sign out'}
              </span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
