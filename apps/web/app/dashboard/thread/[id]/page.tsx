import { Suspense } from 'react';
import ThreadDetailClient from './thread-detail-client';
import { Spinner } from '@/components/ui';

export const instant = false;

export default function ThreadPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    return (
        <Suspense
            fallback={
                <main className="min-h-full flex-1 bg-paper px-5 py-8 md:px-8 md:py-10">
                    <div className="mx-auto max-w-content flex items-center justify-center py-12">
                        <Spinner size="lg" />
                    </div>
                </main>
            }
        >
            <ThreadDetailClient params={params} />
        </Suspense>
    );
}