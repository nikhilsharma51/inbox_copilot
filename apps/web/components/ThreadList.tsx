'use client';

import { useEffect, useState, forwardRef, useImperativeHandle } from 'react';
import { Thread } from '@/lib/types';
import { api, friendlyMessage, APIError } from '@/lib/api';
import { relativeTime, initials, avatarColor, parseSender } from '@/lib/format';
import { Spinner, Alert } from '@/components/ui';
import { Mail, AlertCircle, CheckCircle } from 'lucide-react';

interface ThreadListProps {
  filter?: string;
  search?: string;
}

interface ThreadListHandle {
  refetch: () => Promise<void>;
}

function parseNeedsReply(value: string | boolean): boolean {
  if (typeof value === 'boolean') return value;
  return ['true', 'yes', '1', 'needs_reply'].includes(String(value).toLowerCase());
}

function parsePriority(value: string | number): number {
  const num = parseInt(String(value), 10);
  return isNaN(num) ? 0 : Math.max(0, Math.min(4, num));
}

function parseConfidence(value: string | number): number {
  const num = parseFloat(String(value));
  return isNaN(num) ? 0 : Math.max(0, Math.min(1, num));
}

function getStatusIcon(status: string) {
  switch (status) {
    case 'classified':
      return <CheckCircle size={16} className="text-forest" />;
    case 'needs_review':
      return <AlertCircle size={16} className="text-terracotta" />;
    case 'failed':
      return <AlertCircle size={16} className="text-terracotta" />;
    default:
      return <Mail size={16} className="text-muted" />;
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
      return 'bg-surface-muted text-ink';
    case 'classified':
      return 'bg-sage text-forest';
    case 'needs_review':
      return 'bg-cream text-terracotta';
    case 'failed':
      return 'bg-cream text-terracotta';
    default:
      return 'bg-surface-muted text-ink';
  }
}

function getPriorityColor(priority: number): string {
  if (priority >= 3) return 'border-l-4 border-terracotta';
  if (priority === 2) return 'border-l-4 border-sage';
  return 'border-l-4 border-line';
}

const ThreadListComponent = forwardRef<ThreadListHandle, ThreadListProps>(
  ({ filter = 'all', search = '' }, ref) => {
    const [threads, setThreads] = useState<Thread[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchThreads = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const data = await api.threads.list();
        setThreads(data);
      } catch (err) {
        const message = err instanceof APIError ? friendlyMessage(err) : 'Failed to load threads';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    };

    useImperativeHandle(ref, () => ({
      refetch: fetchThreads,
    }));

    useEffect(() => {
      fetchThreads();
    }, []);

    const filteredThreads = threads.filter((thread) => {
      if (filter === 'needs_reply' && !parseNeedsReply(thread.needs_reply)) {
        return false;
      }

      if (filter === 'needs_review' && thread.status !== 'needs_review') {
        return false;
      }

      if (search) {
        const query = search.toLowerCase();
        return (
          thread.sender.toLowerCase().includes(query) ||
          thread.subject.toLowerCase().includes(query) ||
          (thread.summary && thread.summary.toLowerCase().includes(query)) ||
          thread.snippet.toLowerCase().includes(query)
        );
      }

      return true;
    });

    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center py-12 gap-4">
          <Spinner size="lg" />
          <p className="text-sm text-ink-soft">Loading threads...</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="p-4">
          <Alert type="error" title="Error loading threads" message={error} />
        </div>
      );
    }

    if (filteredThreads.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Mail size={40} className="text-muted mb-4" />
          <h3 className="font-semibold text-ink mb-2">No threads found</h3>
          <p className="text-sm text-ink-soft">
            {search ? 'Try a different search term' : 'Your inbox is empty'}
          </p>
        </div>
      );
    }

    return (
      <div className="divide-y divide-line">
        {filteredThreads.map((thread) => {
          const { name, email } = parseSender(thread.sender);
          const color = avatarColor(email);
          const priority = parsePriority(thread.priority ?? 0);
          const confidence = parseConfidence(thread.confidence ?? 0);
          const needsReply = parseNeedsReply(thread.needs_reply);
          const time = relativeTime(thread.last_message_at);

          const colorClasses: Record<string, string> = {
            forest: 'bg-forest text-surface',
            terracotta: 'bg-terracotta text-surface',
            sage: 'bg-sage text-forest',
            ink: 'bg-ink text-surface',
            paper: 'bg-paper text-ink',
            surface: 'bg-surface-muted text-ink',
          };

          return (
            <div
              key={thread.id}
              className={`flex items-start gap-4 p-4 hover:bg-surface-muted transition-colors cursor-pointer ${getPriorityColor(priority)}`}
            >
              <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm ${colorClasses[color]}`}>
                {initials(name)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-3 mb-1">
                  <div className="min-w-0">
                    <p className={`text-sm font-medium truncate ${needsReply ? 'text-ink font-semibold' : 'text-ink'}`}>
                      {name}
                    </p>
                    <p className="text-sm font-medium text-ink truncate">
                      {thread.subject}
                    </p>
                  </div>
                  <span className="text-xs text-muted flex-shrink-0 whitespace-nowrap">{time}</span>
                </div>

                <p className="text-sm text-ink-soft line-clamp-2 mb-2">
                  {thread.summary || thread.snippet}
                </p>

                <div className="flex items-center gap-2 flex-wrap">
                  {thread.category && (
                    <span className="inline-block px-2.5 py-1 text-xs font-medium rounded-control bg-surface-muted text-ink">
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
                    <span className="inline-block px-2.5 py-1 text-xs font-medium rounded-control bg-surface-muted text-muted">
                      {Math.round(confidence * 100)}% confident
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }
);

ThreadListComponent.displayName = 'ThreadList';

export const ThreadList = ThreadListComponent;
