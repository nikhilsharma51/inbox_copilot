'use client';

import { Thread } from '@/lib/types';
import { relativeTime, initials, avatarColor, parseSender } from '@/lib/format';
import { Mail, AlertCircle, CheckCircle } from 'lucide-react';
import Link from 'next/link';

interface ThreadHeaderProps {
  thread: Thread;
  filterParam?: string;
  searchParam?: string;
}

function getStatusIcon(status: string) {
  switch (status) {
    case 'classified':
      return <CheckCircle size={16} className="text-[#354F42]" />;
    case 'needs_review':
      return <AlertCircle size={16} className="text-terracotta" />;
    case 'failed':
      return <AlertCircle size={16} className="text-terracotta" />;
    default:
      return <Mail size={16} className="text-[#858B80]" />;
  }
}

function getStatusLabel(status: string): string {
  switch (status) {
    case 'new':
      return 'New';
    case 'classified':
      return 'Classified';
    case 'needs_review':
      return 'Needs review';
    case 'failed':
      return 'Failed';
    default:
      return status;
  }
}

function getStatusBadgeColor(status: string): string {
  switch (status) {
    case 'new':
      return 'bg-white-muted text-[#263B32]';
    case 'classified':
      return 'bg-sage text-[#354F42]';
    case 'needs_review':
      return 'bg-cream text-terracotta';
    case 'failed':
      return 'bg-cream text-terracotta';
    default:
      return 'bg-white-muted text-[#263B32]';
  }
}

export function ThreadHeader({ thread, filterParam = 'all', searchParam = '' }: ThreadHeaderProps) {
  const { name, email } = parseSender(thread.sender);
  const color = avatarColor(email);
  const time = relativeTime(thread.last_message_at);

  const colorClasses: Record<string, string> = {
    forest: 'bg-forest text-surface',
    terracotta: 'bg-terracotta text-surface',
    sage: 'bg-sage text-[#354F42]',
    ink: 'bg-ink text-surface',
    paper: 'bg-paper text-[#263B32]',
    surface: 'bg-white-muted text-[#263B32]',
  };

  const backUrl = new URLSearchParams();
  if (filterParam && filterParam !== 'all') {
    backUrl.set('filter', filterParam);
  }
  if (searchParam) {
    backUrl.set('search', searchParam);
  }
  const backHref = `/dashboard${backUrl.size > 0 ? '?' + backUrl.toString() : ''}`;

  return (
    <div className="border-b border-line pb-6 mb-6">
      <Link
        href={backHref}
        className="inline-flex items-center gap-2 text-sm text-[#354F42] hover:underline mb-4"
      >
        ← Back to inbox
      </Link>

      <div className="flex gap-4 mb-4">
        <div className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center font-semibold text-sm ${colorClasses[color]}`}>
          {initials(name)}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-[#263B32]">{name}</p>
          <p className="text-sm text-[#263B32]-soft truncate">{email}</p>
          <p className="text-xs text-[#858B80] mt-1">{time}</p>
        </div>
      </div>

      <h1 className="text-2xl font-serif text-[#263B32] mb-4">{thread.subject}</h1>

      {thread.summary && (
        <p className="text-sm text-[#263B32]-soft mb-4 leading-relaxed">{thread.summary}</p>
      )}

      <div className="flex items-center gap-2 flex-wrap">
        {thread.category && (
          <span className="inline-block px-2.5 py-1 text-xs font-medium rounded-control bg-white-muted text-[#263B32]">
            {thread.category}
          </span>
        )}

        <div className="flex items-center gap-2">
          {getStatusIcon(thread.status)}
          <span className={`inline-block px-2.5 py-1 text-xs font-medium rounded-control ${getStatusBadgeColor(thread.status)}`}>
            {getStatusLabel(thread.status)}
          </span>
        </div>

        {thread.priority !== null && thread.priority >= 3 && (
          <span className="inline-block px-2.5 py-1 text-xs font-medium rounded-control bg-terracotta text-surface">
            High priority
          </span>
        )}
      </div>
    </div>
  );
}
