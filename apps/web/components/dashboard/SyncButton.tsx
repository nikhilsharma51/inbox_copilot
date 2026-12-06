'use client';

import { useState, useEffect } from 'react';
import { RefreshCw, ArrowRight, CheckCircle } from 'lucide-react';
import { api, friendlyMessage, APIError } from '@/lib/api';

interface SyncButtonProps {
  onSyncComplete?: () => void;
}

function getLastSyncedTime(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = localStorage.getItem('lastSyncedTime');
    return stored ? new Date(stored).toISOString() : null;
  } catch {
    return null;
  }
}

function setLastSyncedTime(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('lastSyncedTime', new Date().toISOString());
  } catch {
  }
}

function relativeTimeFromNow(isoString: string): string {
  const date = new Date(isoString);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

export function SyncButton({ onSyncComplete }: SyncButtonProps) {
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultText, setResultText] = useState<string | null>(null);
  const [lastSynced, setLastSynced] = useState<string | null>(() => getLastSyncedTime());

  useEffect(() => {
    if (!resultText) return;
    const timer = setTimeout(() => setResultText(null), 4000);
    return () => clearTimeout(timer);
  }, [resultText]);

  const handleSync = async () => {
    if (isSyncing) return;

    try {
      setIsSyncing(true);
      setError(null);
      const result = await api.sync();
      const { inserted = 0, updated = 0 } = result as { inserted?: number; updated?: number };
      const parts = [];
      if (inserted > 0) parts.push(`${inserted} new`);
      if (updated > 0) parts.push(`${updated} updated`);
      setResultText(parts.length > 0 ? parts.join(', ') : 'Sync complete');
      const now = new Date().toISOString();
      setLastSynced(now);
      setLastSyncedTime();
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
      <div className="p-4 bg-cream text-terracotta rounded-control text-sm">
        {error}
      </div>
    );
  }

  if (resultText) {
    return (
      <div className="flex items-center gap-2 text-sm text-[#354F42]">
        <CheckCircle size={16} />
        <span>{resultText}</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={handleSync}
        disabled={isSyncing}
        className="inline-flex min-h-11 items-center gap-2.5 rounded-control bg-forest px-5 py-2.5 text-xs font-medium text-surface transition-colors duration-150 hover:bg-forest-hover disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2"
      >
        <RefreshCw size={14} strokeWidth={1.8} className={isSyncing ? 'animate-spin' : ''} />
        {isSyncing ? 'Syncing...' : 'Sync inbox'}
        <ArrowRight size={14} strokeWidth={1.8} />
      </button>
      {lastSynced && (
        <p className="text-xs text-[#858B80]">
          Last synced {relativeTimeFromNow(lastSynced)}
        </p>
      )}
    </div>
  );
}
