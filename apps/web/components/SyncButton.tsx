'use client';

import { useState } from 'react';
import { RefreshCw, ArrowRight } from 'lucide-react';
import { api, friendlyMessage, APIError } from '@/lib/api';

interface SyncButtonProps {
  onSyncComplete?: () => void;
}

export function SyncButton({ onSyncComplete }: SyncButtonProps) {
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSync = async () => {
    try {
      setIsSyncing(true);
      setError(null);
      await api.sync();
      onSyncComplete?.();
    } catch (err) {
      const message = err instanceof APIError ? friendlyMessage(err) : 'Failed to sync inbox';
      setError(message);
    } finally {
      setIsSyncing(false);
    }
  };

  if (error) {
    return (
      <div className="mt-7 p-4 bg-cream text-terracotta rounded-control text-sm">
        {error}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={handleSync}
      disabled={isSyncing}
      className="mt-7 inline-flex min-h-11 items-center gap-2.5 rounded-control bg-forest px-5 py-2.5 text-xs font-medium text-surface transition-colors duration-150 hover:bg-forest-hover disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2"
    >
      <RefreshCw size={14} strokeWidth={1.8} className={isSyncing ? 'animate-spin' : ''} />
      {isSyncing ? 'Syncing...' : 'Sync inbox'}
      <ArrowRight size={14} strokeWidth={1.8} />
    </button>
  );
}
