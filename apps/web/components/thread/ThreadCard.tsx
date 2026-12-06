'use client';

import Link from 'next/link';
import { Thread } from '@/lib/types';
import { relativeTime, initials, avatarColor, parseSender, parseNeedsReply, parsePriority, parseConfidence } from '@/lib/format';
import { Mail, AlertCircle, CheckCircle } from 'lucide-react';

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

function getPriorityColor(priority: number): string {
  if (priority >= 3) return 'border-l-4 border-terracotta';
  if (priority === 2) return 'border-l-4 border-sage';
  return 'border-l-4 border-line';
}

interface ThreadCardProps {
  thread: Thread;
}

export function ThreadCard({ thread }: ThreadCardProps) {
  const { name, email } = parseSender(thread.sender);
  const color = avatarColor(email);
  const priority = parsePriority(thread.priority ?? 0);
  const confidence = parseConfidence(thread.confidence ?? 0);
  const needsReply = parseNeedsReply(thread.needs_reply);
  const time = relativeTime(thread.last_message_at);

  const colorClasses: Record<string, string> = {
    forest: 'bg-forest text-surface',
    terracotta: 'bg-terracotta text-surface',
    sage: 'bg-sage text-[#354F42]',
    ink: 'bg-ink text-surface',
    paper: 'bg-paper text-[#263B32]',
    surface: 'bg-white-muted text-[#263B32]',
  };

  return (
    <Link href={`/dashboard/thread/${thread.id}`}>
      <div
        className={`flex items-start gap-4 p-4 hover:bg-white-muted transition-colors cursor-pointer ${getPriorityColor(priority)}`}
      >
      <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm ${colorClasses[color]}`}>
        {initials(name)}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-3 mb-1">
          <div className="min-w-0">
            <p className={`text-sm font-medium truncate ${needsReply ? 'text-[#263B32] font-semibold' : 'text-[#263B32]'}`}>
              {name}
            </p>
            <p className="text-sm font-medium text-[#263B32] truncate">
              {thread.subject}
            </p>
          </div>
          <span className="text-xs text-[#858B80] flex-shrink-0 whitespace-nowrap">{time}</span>
        </div>

        <p className="text-sm text-[#263B32]-soft line-clamp-2 mb-2">
          {thread.summary || thread.snippet}
        </p>

        <div className="flex items-center gap-2 flex-wrap">
          {thread.category && (
            <span className="inline-block px-2.5 py-1 text-xs font-medium rounded-control bg-white-muted text-[#263B32]">
              {thread.category}
            </span>
          )}

          {needsReply && (
            <span className="inline-block px-2.5 py-1 text-xs font-medium rounded-control bg-cream text-terracotta">
              Needs reply
            </span>
          )}

          <div className="flex items-center gap-2">
            {getStatusIcon(thread.status)}
            <span className={`inline-block px-2.5 py-1 text-xs font-medium rounded-control ${getStatusBadgeColor(thread.status)}`}>
              {getStatusLabel(thread.status)}
            </span>
          </div>

          {confidence > 0 && thread.status === 'classified' && (
            <span className="inline-block px-2.5 py-1 text-xs font-medium rounded-control bg-white-muted text-[#858B80]">
              {Math.round(confidence * 100)}% confident
            </span>
          )}
        </div>
      </div>
    </div>
    </Link>
  );
}
