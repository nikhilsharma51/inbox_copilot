'use client';

import { ReactNode } from 'react';
import { ErrorBoundary } from '@/components/error/error-boundary';

export default function LoginProviders({
    children,
}: {
    children: ReactNode;
}) {
    return (
        <ErrorBoundary>
            {children}
        </ErrorBoundary>
    );
}
