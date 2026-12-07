"use client"
import { Inbox } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useThreads } from '@/contexts/ThreadsContext';
import { SyncButton } from '@/components/dashboard/SyncButton';
import { ClassifyButton } from '@/components/dashboard/ClassifyButton';
import { ThreadList } from '@/components/thread/ThreadList';

export default function DashboardPage() {
    const { threads, refetchThreads } = useThreads();
    const searchParams = useSearchParams();
    const filter = searchParams.get('filter') ?? 'all';

    return (
        <main className="min-h-full flex-1 bg-paper px-5 py-8 md:px-8 md:py-10">
            <div className="mx-auto max-w-content">
                <header className="mb-10 md:mb-12">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-[#858B80]">
                        Your inbox
                    </p>

                    <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                        <div>
                            <h1 className="font-serif text-4xl md:text-5xl leading-tight tracking-tight text-[#263B32]">
                                Conversations
                            </h1>

                            <p className="mt-3 max-w-xl text-base leading-relaxed text-[#263B32]-soft">
                                Your emails, sorted and ready for action.
                            </p>
                        </div>

                        <div className="flex items-center gap-2 text-xs text-[#858B80]">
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
                    className="overflow-hidden rounded-card border border-line bg-white shadow-soft"
                >
                    <div className="flex items-center justify-between border-b border-line px-5 py-4 md:px-7">
                        <div className="flex items-center gap-2.5">
                            <Inbox
                                size={17}
                                strokeWidth={1.7}
                                className="text-[#263B32]-soft"
                            />
                            <h2 className="text-sm font-semibold text-[#354F42]">
                                {filter === 'needs_reply' ? 'Needs reply' : filter === 'needs_review' ? 'Needs review' : 'All conversations'}
                            </h2>
                        </div>

                        <span className="rounded-control bg-white-muted px-2.5 py-1 text-xs font-medium text-[#858B80]">
                            {filter === 'needs_reply' ? 'Needs reply' : filter === 'needs_review' ? 'Needs review' : 'All mail'}
                        </span>
                    </div>

                    <ThreadList filter={filter} />
                </section>
            </div>
        </main>
    );
}
