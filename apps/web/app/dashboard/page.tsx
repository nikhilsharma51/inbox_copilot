
'use client';

import { Spinner, EmptyState } from '@/components/ui';
import { Inbox, RefreshCw, ArrowRight } from 'lucide-react';

export default function DashboardPage() {
  const isLoading = false;

  return (
    <main className="min-h-full flex-1 bg-[#F7F6F0] px-5 py-8 md:px-8 md:py-10">
      <div className="mx-auto max-w-content">
        {/* Page Header */}
        <header className="mb-10 md:mb-12">
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#858B80]">
            Your inbox
          </p>

          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <h1 className="font-serif text-[38px] leading-[1.12] tracking-[-1.2px] text-[#263B32] md:text-[48px]">
                Conversations
              </h1>

              <p className="mt-3 max-w-xl text-[14px] leading-7 text-[#68776C]">
                Your emails, sorted and ready for action.
              </p>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-[#858B80]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#A8B6A2]" />
              <span>Inbox overview</span>
            </div>
          </div>
        </header>

        {/* Thread List */}
        <section
          aria-label="Email conversations"
          className="overflow-hidden rounded-[16px] border border-[#E5E3D9] bg-[#FFFDF8] shadow-[0_2px_10px_rgba(38,59,50,0.025)]"
        >
          {/* Section Header */}
          <div className="flex items-center justify-between border-b border-[#E5E3D9] px-5 py-4 md:px-7">
            <div className="flex items-center gap-2.5">
              <Inbox
                size={17}
                strokeWidth={1.7}
                className="text-[#52645A]"
              />
              <h2 className="text-[13px] font-semibold text-[#354F42]">
                All conversations
              </h2>
            </div>

            <span className="rounded-md bg-[#F0EFE8] px-2.5 py-1 text-[10px] font-medium text-[#858B80]">
              All mail
            </span>
          </div>

          {isLoading ? (
            <div className="flex min-h-[360px] flex-col items-center justify-center gap-4 px-6">
              <Spinner size="lg" />
              <p className="text-[13px] text-[#68776C]">
                Loading your conversations...
              </p>
            </div>
          ) : (
            <div className="flex min-h-[390px] flex-col items-center justify-center px-6 py-16 text-center">
              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E5E3D9] bg-[#F7F6F0]">
                <Inbox
                  size={25}
                  strokeWidth={1.5}
                  className="text-[#52645A]"
                />
              </div>

              <h3 className="font-serif text-[25px] tracking-[-0.4px] text-[#263B32]">
                No conversations yet
              </h3>

              <p className="mt-2 max-w-sm text-[13px] leading-6 text-[#858B80]">
                Your inbox is waiting. Sync your Gmail account to bring your
                recent conversations here.
              </p>

              <button
                type="button"
                onClick={() => {
                  console.log('Sync action - to be implemented');
                }}
                className="mt-7 inline-flex min-h-11 items-center gap-2.5 rounded-[9px] bg-[#354F42] px-5 py-2.5 text-[12px] font-medium text-[#FFFDF8] transition-colors duration-150 hover:bg-[#293F35] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#354F42] focus-visible:ring-offset-2"
              >
                <RefreshCw size={14} strokeWidth={1.8} />
                Sync inbox
                <ArrowRight size={14} strokeWidth={1.8} />
              </button>

              <p className="mt-4 text-[10px] text-[#A0A195]">
                Your emails stay yours. You remain in control.
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
