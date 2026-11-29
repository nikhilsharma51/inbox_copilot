'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Thread, Message } from '@/lib/types';
import { friendlyMessage, APIError } from '@/lib/api';
import { useThreads } from '@/contexts/ThreadsContext';
import { ThreadHeader } from '@/components/ThreadHeader';
import { MessageList } from '@/components/MessageList';
import { Spinner } from '@/components/ui';
import { RotateCw } from 'lucide-react';

interface ThreadDetailProps {
  params: { id: string };
}

export default function ThreadDetailPage({ params }: ThreadDetailProps) {
  const { id } = params;
  const searchParams = useSearchParams();
  const filterParam = searchParams.get('filter') || 'all';
  const searchParam = searchParams.get('search') || '';

  const { getThread, getThreadDetail } = useThreads();
  const cachedThread = getThread(id);

  const [thread, setThread] = useState<Thread | null>(cachedThread || null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(!cachedThread);
  const [messagesError, setMessagesError] = useState<string | null>(null);
  const [reconnectBanner, setReconnectBanner] = useState(false);

  useEffect(() => {
    const loadDetail = async () => {
      try {
        const detail = await getThreadDetail(id);
        setThread(detail);
        setMessages(detail.messages || []);
        setMessagesError(null);
        setReconnectBanner(false);
      } catch (err) {
        if (err instanceof APIError) {
          if (err.status === 401) {
            setMessagesError('Session expired. Please sign in again.');
          } else if (err.message.includes('reconnect_needed')) {
            setReconnectBanner(true);
            setMessagesError('Gmail connection lost. Please reconnect your account.');
          } else {
            setMessagesError(friendlyMessage(err));
          }
        } else {
          setMessagesError('Failed to load messages');
        }
      } finally {
        setMessagesLoading(false);
      }
    };

    if (!cachedThread) {
      loadDetail();
    } else {
      loadDetail();
    }
  }, [id, cachedThread, getThreadDetail]);

  if (!thread) {
    return (
      <main className="min-h-full flex-1 bg-paper px-5 py-8 md:px-8 md:py-10">
        <div className="mx-auto max-w-content flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-full flex-1 bg-paper px-5 py-8 md:px-8 md:py-10">
      <div className="mx-auto max-w-content">
        <ThreadHeader thread={thread} filterParam={filterParam} searchParam={searchParam} />

        {reconnectBanner && (
          <div className="mb-6 p-4 bg-cream text-terracotta rounded-control text-sm flex items-center gap-2">
            <span className="font-medium">Your Gmail connection was lost.</span>
            <a href="/dashboard/settings" className="underline font-medium">
              Reconnect now
            </a>
          </div>
        )}

        {messagesError && !reconnectBanner && (
          <div className="mb-6 p-4 bg-cream text-terracotta rounded-control text-sm">
            <div className="flex items-center justify-between">
              <span>{messagesError}</span>
              <button
                onClick={async () => {
                  setMessagesLoading(true);
                  setMessagesError(null);
                  try {
                    const detail = await getThreadDetail(id);
                    setMessages(detail.messages || []);
                  } catch (err) {
                    setMessagesError(err instanceof APIError ? friendlyMessage(err) : 'Failed to load messages');
                  } finally {
                    setMessagesLoading(false);
                  }
                }}
                className="inline-flex items-center gap-1 text-terracotta hover:underline"
              >
                <RotateCw size={14} />
                Retry
              </button>
            </div>
          </div>
        )}

        <section className="mb-8">
          {messagesLoading ? (
            <div className="flex items-center justify-center py-12 gap-4">
              <Spinner size="lg" />
              <p className="text-sm text-ink-soft">Loading messages...</p>
            </div>
          ) : (
            <MessageList messages={messages} />
          )}
        </section>

        <div className="border-t border-line pt-8 min-h-[200px] bg-surface-muted rounded-card p-6">
          <p className="text-sm text-ink-soft">Draft composer and draft list coming soon</p>
        </div>
      </div>
    </main>
  );
}
