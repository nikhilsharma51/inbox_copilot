
'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Inbox,
  Reply,
  AlertCircle,
} from 'lucide-react';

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
  const activeFilter = searchParams.get('filter') || 'all';

  return (
    <nav
      aria-label="Mail folders"
      className="flex h-full w-full flex-col border-t border-[#E5E3D9] bg-[#FFFDF8] md:border-r md:border-t-0"
    >
      <div className="flex flex-1 flex-col p-5 md:p-6">
        <p className="mb-5 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#92968A]">
          Folders
        </p>

        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = activeFilter === item.id;
            const count = counts[item.id] || 0;
            const Icon = item.icon;

            return (
              <li key={item.id}>
                <Link
                  href={`/dashboard?filter=${item.id}`}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group flex min-h-11 items-center justify-between gap-3 rounded-[10px] px-3.5 py-2.5 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#354F42] ${
                    isActive
                      ? 'bg-[#354F42] text-[#FFFDF8]'
                      : 'text-[#52645A] hover:bg-[#F0EFE8] hover:text-[#263B32]'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Icon
                      size={17}
                      strokeWidth={1.7}
                      className={
                        isActive
                          ? 'shrink-0 text-[#F7F6F0]'
                          : 'shrink-0 text-[#858B80] group-hover:text-[#354F42]'
                      }
                    />
                    <span>{item.label}</span>
                  </span>

                  {count > 0 && (
                    <span
                      className={`min-w-6 rounded-md px-1.5 py-1 text-center text-[10px] font-semibold tabular-nums ${
                        isActive
                          ? 'bg-white/15 text-[#FFFDF8]'
                          : 'bg-[#DCE6D9] text-[#354F42]'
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
      </div>

      <div className="border-t border-[#E5E3D9] px-6 py-5">
        <p className="text-[12px] font-semibold tracking-[-0.2px] text-[#354F42]">
          Inbox Copilot
        </p>
        <p className="mt-2 max-w-[210px] text-[11px] leading-[1.7] text-[#858B80]">
          AI handles the sorting. You make the decisions.
        </p>
      </div>
    </nav>
  );
}
