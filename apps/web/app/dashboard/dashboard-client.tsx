"use client"
import { Inbox } from 'lucide-react';
import { useThreads } from '@/contexts/ThreadsContext';
import { SyncButton } from '@/components/SyncButton';
import { ClassifyButton } from '@/components/ClassifyButton';
import { ThreadList } from '@/components/ThreadList';

export default function DashboardPage() {
    const { threads, refetchThreads } = useThreads();

    return (
        <main className="min-h-full flex-1 bg-paper px-5 py-8 md:px-8 md:py-10">
            <div className="mx-auto max-w-content">
                <header className="mb-10 md:mb-12">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted">
                        Your inbox
                    </p>

                    <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                        <div>
                            <h1 className="font-serif text-4xl md:text-5xl leading-tight tracking-tight text-ink">
                                Conversations
                            </h1>

                            <p className="mt-3 max-w-xl text-base leading-relaxed text-ink-soft">
                                Your emails, sorted and ready for action.
                            </p>
                        </div>

                        <div className="flex items-center gap-2 text-xs text-muted">
                            <span className="h-1.5 w-1.5 rounded-full bg-muted" />
                            <span>Inbox overview</span>
                        </div>
                    </div>
                </header>

                <div className="mb-6 flex flex-wrap gap-4">
                    <div className="flex-1 min-w-[220px]">
                        <SyncButton onSyncComplete={refetchThreads} />
                    </div>
                    <div className="flex-1 min-w-[220px]">
                        <ClassifyButton threads={threads} onClassifyComplete={refetchThreads} />
                    </div>
                </div>

                <section
                    aria-label="Email conversations"
                    className="overflow-hidden rounded-card border border-line bg-surface shadow-soft"
                >
                    <div className="flex items-center justify-between border-b border-line px-5 py-4 md:px-7">
                        <div className="flex items-center gap-2.5">
                            <Inbox
                                size={17}
                                strokeWidth={1.7}
                                className="text-ink-soft"
                            />
                            <h2 className="text-sm font-semibold text-forest">
                                All conversations
                            </h2>
                        </div>

                        <span className="rounded-control bg-surface-muted px-2.5 py-1 text-xs font-medium text-muted">
                            All mail
                        </span>
                    </div>

                    <ThreadList />
                </section>
            </div>
        </main>
    );
}
