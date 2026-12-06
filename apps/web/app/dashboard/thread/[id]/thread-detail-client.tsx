
'use client';

import { use, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { RotateCw } from 'lucide-react';

import { Thread, Message } from '@/lib/types';
import { friendlyMessage, APIError } from '@/lib/api';
import { useThreads } from '@/contexts/ThreadsContext';

import { ThreadHeader } from '@/components/thread/ThreadHeader';
import { MessageList } from '@/components/dashboard/MessageList';
import { Spinner } from '@/components/ui';
import { CreateDraftButton } from '@/components/draft/CreateDraftButton';
import { DraftsList } from '@/components/draft/DraftsList';

interface ThreadDetailProps {
    params: Promise<{ id: string }>;
}

export default function ThreadDetailClient({ params }: ThreadDetailProps) {
    const { id } = use(params);

    const searchParams = useSearchParams();
    const filterParam = searchParams.get('filter') || 'all';
    const searchParam = searchParams.get('search') || '';

    const { getThread, getThreadDetail } = useThreads();

    const cachedThread = getThread(id);

    const [thread, setThread] = useState<Thread | null>(cachedThread || null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [messagesLoading, setMessagesLoading] = useState(true);
    const [messagesError, setMessagesError] = useState<string | null>(null);
    const [reconnectBanner, setReconnectBanner] = useState(false);

    const handleFetchError = useCallback((err: unknown) => {
        if (err instanceof APIError) {
            if (err.status === 401) {
                setMessagesError('Session expired. Please sign in again.');
            } else if (err.message.includes('reconnect_needed')) {
                setReconnectBanner(true);
                setMessagesError(
                    'Gmail connection lost. Please reconnect your account.'
                );
            } else {
                setMessagesError(friendlyMessage(err));
            }
        } else {
            setMessagesError('Failed to load messages');
        }
    }, []);

    const fetchDetail = useCallback(async () => {
        try {
            const detail = await getThreadDetail(id);

            setThread(detail);
            setMessages(detail.messages || []);
            setMessagesError(null);
            setReconnectBanner(false);
        } catch (err) {
            handleFetchError(err);
        }
    }, [id, getThreadDetail, handleFetchError]);

    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            try {
                const detail = await getThreadDetail(id);

                if (cancelled) return;

                setThread(detail);
                setMessages(detail.messages || []);
                setMessagesError(null);
                setReconnectBanner(false);
            } catch (err) {
                if (!cancelled) {
                    handleFetchError(err);
                }
            } finally {
                if (!cancelled) {
                    setMessagesLoading(false);
                }
            }
        };

        load();

        return () => {
            cancelled = true;
        };
    }, [id, getThreadDetail, handleFetchError]);

    const handleRetry = async () => {
        setMessagesLoading(true);
        setMessagesError(null);
        setReconnectBanner(false);

        await fetchDetail();

        setMessagesLoading(false);
    };

    if (!thread && messagesLoading) {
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

                {thread && (
                    <ThreadHeader
                        thread={thread}
                        filterParam={filterParam}
                        searchParam={searchParam}
                    />
                )}

                {reconnectBanner && (
                    <div className="mb-6 flex flex-wrap items-center gap-2 rounded-control bg-cream p-4 text-sm text-terracotta">
                        <span className="font-medium">
                            Your Gmail connection was lost.
                        </span>

                        <a
                            href="/dashboard/settings"
                            className="font-medium underline underline-offset-2 transition-opacity hover:opacity-75"
                        >
                            Reconnect now
                        </a>
                    </div>
                )}

                {messagesError && !reconnectBanner && (
                    <div className="mb-6 rounded-control bg-cream p-4 text-sm text-terracotta">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <span>{messagesError}</span>

                            <button
                                type="button"
                                onClick={handleRetry}
                                disabled={messagesLoading}
                                className="inline-flex shrink-0 items-center gap-1.5 font-medium transition-opacity hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <RotateCw
                                    size={14}
                                    className={messagesLoading ? 'animate-spin' : ''}
                                />
                                Retry
                            </button>
                        </div>
                    </div>
                )}

                {thread && (
                    <section className="mb-8">
                        {messagesLoading ? (
                            <div className="flex items-center justify-center gap-4 py-12">
                                <Spinner size="lg" />
                                <p className="text-sm text-[#263B32]-soft">
                                    Loading messages...
                                </p>
                            </div>
                        ) : (
                            <MessageList messages={messages} />
                        )}
                    </section>
                )}

                {thread && (
                    <section className="min-h-[200px] space-y-4 rounded-card border-t border-line bg-white-muted p-6 pt-8">
                        <CreateDraftButton threadId={thread.id} />
                        <DraftsList threadId={thread.id} />
                    </section>
                )}

            </div>
        </main>
    );
}
