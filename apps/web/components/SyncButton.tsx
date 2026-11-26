'use client';

import { RefreshCw, ArrowRight } from 'lucide-react';

export function SyncButton() {
  const handleSync = () => {
    console.log('Sync action - to be implemented');
  };

  return (
    <button
      type="button"
      onClick={handleSync}
      className="mt-7 inline-flex min-h-11 items-center gap-2.5 rounded-control bg-forest px-5 py-2.5 text-xs font-medium text-surface transition-colors duration-150 hover:bg-forest-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2"
    >
      <RefreshCw size={14} strokeWidth={1.8} />
      Sync inbox
      <ArrowRight size={14} strokeWidth={1.8} />
    </button>
  );
}
