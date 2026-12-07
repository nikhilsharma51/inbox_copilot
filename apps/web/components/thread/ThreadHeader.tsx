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
<div className="mb-6 border-b border-line pb-6">
    <Link
      href={backHref}
      className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-[#354F42] transition-colors hover:text-[#354F42]-hover"
    >
      <span aria-hidden="true">←</span>
      <span>Back to inbox</span>
    </Link>

    <div className="mb-5 flex items-start">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[#263B32]">
          {name}
        </p>
        <p className="mt-0.5 truncate text-sm text-[#263B32]-soft">
          {email}
        </p>
        <p className="mt-1 text-xs text-[#858B80]">
          {time}
        </p>
      </div>
    </div>

    <h1 className="mb-3 font-serif text-2xl leading-snug text-[#263B32]">
      {thread.subject}
    </h1>

    {thread.summary && (
      <p className="mb-4 max-w-3xl text-sm leading-relaxed text-[#263B32]-soft">
        {thread.summary}
      </p>
    )}

    <div className="flex flex-wrap items-center gap-2">
      {thread.category && (
        <span className="inline-flex items-center rounded-control bg-white-muted px-2.5 py-1 text-xs font-medium text-[#263B32]">
          {thread.category}
        </span>
      )}

      <div className="flex items-center gap-2">
        {getStatusIcon(thread.status)}
        <span
          className={`inline-flex items-center rounded-control px-2.5 py-1 text-xs font-medium ${getStatusBadgeColor(thread.status)}`}
        >
          {getStatusLabel(thread.status)}
        </span>
      </div>

      {thread.priority !== null && thread.priority >= 3 && (
        <span className="inline-flex items-center rounded-control bg-cream px-2.5 py-1 text-xs font-medium text-terracotta">
          High priority
        </span>
      )}
    </div>
  </div>
  );
}
