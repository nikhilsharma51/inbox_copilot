'use client';

import { Thread } from '@/lib/types';
import { useClassifyProgress } from '@/hooks/useClassifyProgress';
import { Zap, RotateCw } from 'lucide-react';

interface ClassifyButtonProps {
  threads: Thread[];
  onClassifyComplete?: () => void;
}

export function ClassifyButton({ threads, onClassifyComplete }: ClassifyButtonProps) {
  const progress = useClassifyProgress(onClassifyComplete);

  const hasNewThreads = threads.some((t) => t.status === 'new');
  const isDisabled = !hasNewThreads || progress.isRunning;

  if (progress.isRunning) {
    return (
      <div className="flex flex-col gap-3">
        <button
          type="button"
          disabled
          className="inline-flex min-h-11 items-center gap-2.5 rounded-control bg-sage px-5 py-2.5 text-xs font-medium text-[#354F42] transition-colors duration-150 opacity-50 cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2"
        >
          <Zap size={14} strokeWidth={1.8} />
          Classifying...
        </button>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[#858B80]">
            <span>Progress</span>
            <span>
              {progress.classified} / {progress.total}
            </span>
          </div>
          <div className="h-2 bg-white-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-sage transition-all duration-300"
              style={{
                width:
                  progress.total > 0
                    ? `${(progress.classified / progress.total) * 100}%`
                    : '0%',
              }}
            />
          </div>
          <p className="text-xs text-[#263B32]-soft">This can take a minute</p>
        </div>
      </div>
    );
  }

  if (progress.error) {
    return (
      <div className="flex flex-col gap-2">
        <div className="p-3 bg-cream text-terracotta rounded-control text-xs">
          {progress.error}
        </div>
        {progress.failedCount > 0 && (
          <button
            type="button"
            onClick={() => progress.retryFailed()}
            className="inline-flex min-h-11 items-center gap-2.5 rounded-control bg-terracotta px-5 py-2.5 text-xs font-medium text-surface transition-colors duration-150 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-2"
          >
            <RotateCw size={14} strokeWidth={1.8} />
            Retry {progress.failedCount} failed
          </button>
        )}
      </div>
    );
  }

  if (progress.failedCount > 0 && !progress.isRunning) {
    return (
      <button
        type="button"
        onClick={() => progress.retryFailed()}
        className="inline-flex min-h-11 items-center gap-2.5 rounded-control bg-terracotta px-5 py-2.5 text-xs font-medium text-surface transition-colors duration-150 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-2"
      >
        <RotateCw size={14} strokeWidth={1.8} />
        Retry {progress.failedCount} failed
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => progress.startClassify()}
      disabled={isDisabled}
      className="inline-flex min-h-11 items-center gap-2.5 rounded-control bg-sage px-5 py-2.5 text-xs font-medium text-[#354F42] transition-colors duration-150 hover:bg-sage/90 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2"
    >
      <Zap size={14} strokeWidth={1.8} />
      Classify inbox
    </button>
  );
}
