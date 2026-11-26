
export const instant = false;

import { Spinner } from '@/components/ui';
import { Inbox } from 'lucide-react';
import { SyncButton } from '@/components/SyncButton';

export default function DashboardPage() {
  const isLoading = false;

  return (
    <main className="min-h-full flex-1 bg-paper px-5 py-8 md:px-8 md:py-10">
      <div className="mx-auto max-w-content">
        {/* Page Header */}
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

        {/* Thread List */}
        <section
          aria-label="Email conversations"
          className="overflow-hidden rounded-card border border-line bg-surface shadow-soft"
        >
          {/* Section Header */}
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

          {isLoading ? (
            <div className="flex min-h-96 flex-col items-center justify-center gap-4 px-6">
              <Spinner size="lg" />
              <p className="text-sm text-ink-soft">
                Loading your conversations...
              </p>
            </div>
          ) : (
            <div className="flex min-h-96 flex-col items-center justify-center px-6 py-16 text-center">
              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-card border border-line bg-paper">
                <Inbox
                  size={25}
                  strokeWidth={1.5}
                  className="text-ink-soft"
                />
              </div>

              <h3 className="font-serif text-2xl text-ink">
                No conversations yet
              </h3>

              <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
                Your inbox is waiting. Sync your Gmail account to bring your
                recent conversations here.
              </p>

              <SyncButton />

              <p className="mt-4 text-xs text-muted">
                Your emails stay yours. You remain in control.
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
