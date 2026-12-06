'use client';

import { useMemo } from 'react';
import { useThreads } from '@/contexts/ThreadsContext';
import { parseNeedsReply } from '@/lib/format';
import { Spinner } from '@/components/ui';
import { Mail } from 'lucide-react';
import { ThreadCard } from './ThreadCard';

interface ThreadListProps {
  filter?: string;
  search?: string;
}

export function ThreadList({ filter = 'all', search = '' }: ThreadListProps) {
  const { threads } = useThreads();
  const isLoading = threads.length === 0;

  const filteredThreads = useMemo(() => {
    return threads.filter((thread) => {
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
  }, [threads, filter, search]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-4">
        <Spinner size="lg" />
        <p className="text-sm text-[#263B32]-soft">Loading threads...</p>
      </div>
    );
  }

  if (filteredThreads.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <Mail size={40} className="text-[#858B80] mb-4" />
        <h3 className="font-semibold text-[#263B32] mb-2">No threads found</h3>
        <p className="text-sm text-[#263B32]-soft">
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
