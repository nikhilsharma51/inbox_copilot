'use client';

import Link from 'next/link';
import { useSearchParams, usePathname } from 'next/navigation';
import { Inbox, Reply, AlertCircle, MessageSquare } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'all', label: 'All mail', icon: Inbox },
  { id: 'needs_reply', label: 'Needs reply', icon: Reply },
  { id: 'needs_review', label: 'Needs review', icon: AlertCircle },
];

interface SidebarProps {
  counts?: Record<string, number>;
}

export function Sidebar({ counts = {} }: SidebarProps) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const activeFilter = searchParams.get('filter') || 'all';
  const isChatPage = pathname === '/dashboard/chat';

  return (
    <nav
      aria-label="Mail folders"
      className="flex h-full w-full flex-col border-t border-line bg-surface md:border-r md:border-t-0"
    >
      <div className="flex flex-1 flex-col p-5 md:p-6">
        <h2 className="mb-3 px-3.5 text-xs font-medium text-muted">
          Folders
        </h2>

        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = activeFilter === item.id;
            const count = counts[item.id] ?? 0;
            const Icon = item.icon;

            return (
              <li key={item.id}>
                <Link
                  href={`/dashboard?filter=${item.id}`}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group flex min-h-11 items-center justify-between gap-3 rounded-control px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
                    isActive
                      ? 'bg-forest text-surface hover:bg-forest-hover'
                      : 'text-ink-soft hover:bg-surface-muted hover:text-ink'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Icon
                      aria-hidden="true"
                      size={17}
                      strokeWidth={1.7}
                      className={
                        isActive
                          ? 'shrink-0 text-surface'
                          : 'shrink-0 text-muted group-hover:text-forest'
                      }
                    />
                    <span>{item.label}</span>
                  </span>

                  {count > 0 && (
                    <span
                      aria-label={`${count} ${count === 1 ? 'item' : 'items'}`}
                      className={`min-w-6 rounded-control px-2 py-0.5 text-center text-xs font-semibold tabular-nums ${
                        isActive
                          ? 'bg-white/15 text-surface'
                          : 'bg-sage text-forest'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Chat link */}
        <div className="mt-6">
          <h2 className="mb-3 px-3.5 text-xs font-medium text-muted">
            Assistant
          </h2>
          <Link
            href="/dashboard/chat"
            aria-current={isChatPage ? 'page' : undefined}
            className={`group flex min-h-11 items-center gap-3 rounded-control px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
              isChatPage
                ? 'bg-forest text-surface hover:bg-forest-hover'
                : 'text-ink-soft hover:bg-surface-muted hover:text-ink'
            }`}
          >
            <MessageSquare
              aria-hidden="true"
              size={17}
              strokeWidth={1.7}
              className={
                isChatPage
                  ? 'shrink-0 text-surface'
                  : 'shrink-0 text-muted group-hover:text-forest'
              }
            />
            <span>Ask your inbox</span>
          </Link>
        </div>
      </div>

      <div className="border-t border-line px-6 py-5">
        <p className="text-sm font-semibold text-ink">
          Inbox Copilot
        </p>
        <p className="mt-1.5 max-w-[220px] text-xs leading-relaxed text-ink-soft">
          Drafts wait for your approval. Nothing is sent without you.
        </p>
      </div>
    </nav>
  );
}