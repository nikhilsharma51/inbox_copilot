'use client';

import { useEffect, useState, forwardRef, useImperativeHandle, useCallback } from 'react';
import { Thread } from '@/lib/types';
import { api, friendlyMessage, APIError } from '@/lib/api';
import { useThreads } from '@/contexts/ThreadsContext';
import { Spinner, Alert } from '@/components/ui';
import { Mail } from 'lucide-react';
import { ThreadCard } from './ThreadCard';

interface ThreadListProps {
  filter?: string;
  search?: string;
  onThreadsLoad?: (threads: Thread[]) => void;
}

interface ThreadListHandle {
  refetch: () => Promise<void>;
}

function parseNeedsReply(value: string | boolean): boolean {
  if (typeof value === 'boolean') return value;
  return ['true', 'yes', '1', 'needs_reply'].includes(String(value).toLowerCase());
}

const ThreadListComponent = forwardRef<ThreadListHandle, ThreadListProps>(
  ({ filter = 'all', search = '', onThreadsLoad }, ref) => {
    const { threads, setThreads } = useThreads();
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchThreads = useCallback(async () => {
      try {
        setIsLoading(true);
        setError(null);
        const data = await api.threads.list();
        setThreads(data);
        onThreadsLoad?.(data);
      } catch (err) {
        const message = err instanceof APIError ? friendlyMessage(err) : 'Failed to load threads';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    }, [setThreads, onThreadsLoad]);

    useImperativeHandle(ref, () => ({
      refetch: fetchThreads,
    }));

    useEffect(() => {
      fetchThreads();
    }, [fetchThreads]);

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
        {filteredThreads.map((thread) => (
          <ThreadCard key={thread.id} thread={thread} />
        ))}
      </div>
    );
  }
);

ThreadListComponent.displayName = 'ThreadList';

export const ThreadList = ThreadListComponent;
