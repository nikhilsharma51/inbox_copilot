
'use client';

import Link from 'next/link';
import { useSearchParams, usePathname } from 'next/navigation';
import {
  Inbox,
  Reply,
  AlertCircle,
  MessageSquare,
  PanelLeftClose,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'all', label: 'All mail', icon: Inbox },
  { id: 'needs_reply', label: 'Needs reply', icon: Reply },
  { id: 'needs_review', label: 'Needs review', icon: AlertCircle },
];

interface SidebarProps {
  counts?: Record<string, number>;
  isCollapsed?: boolean;
  onToggle?: () => void;
}

export function Sidebar({
  counts = {},
  isCollapsed = false,
  onToggle,
}: SidebarProps) {
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const activeFilter = searchParams.get('filter') || 'all';
  const isChatPage = pathname === '/dashboard/chat';

  const linkBase =
    'group relative flex min-h-11 items-center rounded-control text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 focus-visible:ring-offset-surface';

  const inactiveLink =
    'text-[#263B32]-soft hover:bg-white-muted hover:text-[#263B32]';

  const activeLink =
    'bg-forest text-surface hover:bg-forest-hover';

  return (
    <nav
      aria-label="Mail folders"
      className="flex h-full w-full flex-col overflow-hidden border-t border-line bg-white md:border-t-0"
    >
      <div
        className={`flex h-[65px] shrink-0 items-center border-b border-line ${
          isCollapsed ? 'justify-center px-2' : 'justify-between px-5'
        }`}
      >
        {isCollapsed ? (
          <button
            type="button"
            onClick={onToggle}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="flex size-9 items-center justify-center rounded-control bg-ink text-surface transition-opacity duration-150 hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
          >
            <Inbox size={18} strokeWidth={1.7} aria-hidden="true" />
          </button>
        ) : (
          <>
            <h2 className="px-1 text-xs font-semibold tracking-wide text-[#263B32]">
              Folders
            </h2>

            <button
              type="button"
              onClick={onToggle}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="flex size-8 items-center justify-center rounded-control text-[#858B80] transition-colors duration-150 hover:bg-white-muted hover:text-[#263B32] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
            >
              <PanelLeftClose size={17} strokeWidth={1.7} aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      <div
        className={`flex flex-1 flex-col ${
          isCollapsed ? 'items-center px-2 py-5' : 'p-5'
        }`}
      >
        {!isCollapsed && (
          <h2 className="mb-3 px-3.5 text-xs font-medium tracking-wide text-[#858B80]">
            Mail
          </h2>
        )}

        <ul className={`w-full ${isCollapsed ? 'space-y-2' : 'space-y-1'}`}>
          {NAV_ITEMS.map((item) => {
            const isActive = activeFilter === item.id;
            const count = counts[item.id] ?? 0;
            const Icon = item.icon;

            return (
              <li key={item.id}>
                <Link
                  href={`/dashboard?filter=${item.id}`}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={isCollapsed ? item.label : undefined}
                  title={isCollapsed ? item.label : undefined}
                  className={`${linkBase} ${
                    isCollapsed
                      ? 'size-11 justify-center px-0'
                      : 'min-h-11 justify-between gap-3 px-3.5 py-2.5'
                  } ${isActive ? activeLink : inactiveLink}`}
                >
                  <span
                    className={`flex min-w-0 items-center ${
                      isCollapsed ? 'justify-center' : 'gap-3'
                    }`}
                  >
                    <Icon
                      aria-hidden="true"
                      size={17}
                      strokeWidth={1.7}
                      className={
                        isActive
                          ? 'shrink-0 text-surface'
                          : 'shrink-0 text-[#858B80] group-hover:text-[#354F42]'
                      }
                    />

                    <span
                      className={`overflow-hidden whitespace-nowrap transition-all duration-200 ${
                        isCollapsed
                          ? 'w-0 opacity-0'
                          : 'w-auto opacity-100'
                      }`}
                    >
                      {item.label}
                    </span>
                  </span>

                  {count > 0 && (
                    <span
                      aria-label={`${count} ${count === 1 ? 'item' : 'items'}`}
                      className={`shrink-0 rounded-control text-center text-xs font-semibold tabular-nums ${
                        isCollapsed
                          ? 'absolute -right-1 -top-1 flex min-h-4 min-w-4 items-center justify-center bg-sage px-1 text-[10px] text-[#354F42]'
                          : `min-w-6 px-2 py-0.5 ${
                              isActive
                                ? 'bg-white/15 text-surface'
                                : 'bg-sage text-[#354F42]'
                            }`
                      }`}
                    >
                      {isCollapsed && count > 99 ? '99+' : count}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className={`w-full ${isCollapsed ? 'mt-7' : 'mt-7'}`}>
          {!isCollapsed && (
            <h2 className="mb-3 px-3.5 text-xs font-medium tracking-wide text-[#858B80]">
              Assistant
            </h2>
          )}

          <Link
            href="/dashboard/chat"
            aria-current={isChatPage ? 'page' : undefined}
            aria-label={isCollapsed ? 'Ask your inbox' : undefined}
            title={isCollapsed ? 'Ask your inbox' : undefined}
            className={`${linkBase} ${
              isCollapsed
                ? 'size-11 justify-center px-0'
                : 'min-h-11 gap-3 px-3.5 py-2.5'
            } ${isChatPage ? activeLink : inactiveLink}`}
          >
            <MessageSquare
              aria-hidden="true"
              size={17}
              strokeWidth={1.7}
              className={
                isChatPage
                  ? 'shrink-0 text-surface'
                  : 'shrink-0 text-[#858B80] group-hover:text-[#354F42]'
              }
            />

            <span
              className={`overflow-hidden whitespace-nowrap transition-all duration-200 ${
                isCollapsed ? 'w-0 opacity-0' : 'w-auto opacity-100'
              }`}
            >
              Ask your inbox
            </span>
          </Link>
        </div>
      </div>

      <div
        className={`shrink-0 overflow-hidden border-t border-line transition-all duration-200 ${
          isCollapsed ? 'px-2 py-4' : 'px-6 py-5'
        }`}
      >
        {isCollapsed ? (
          <div className="flex justify-center">
            <Inbox
              size={17}
              strokeWidth={1.7}
              className="text-[#858B80]"
              aria-hidden="true"
            />
          </div>
        ) : (
          <>
            <p className="whitespace-nowrap text-sm font-semibold text-[#263B32]">
              Inbox Copilot
            </p>

            <p className="mt-1.5 max-w-[220px] text-xs leading-relaxed text-[#263B32]-soft">
              Drafts wait for your approval. Nothing is sent without you.
            </p>
          </>
        )}
      </div>
    </nav>
  );
}
