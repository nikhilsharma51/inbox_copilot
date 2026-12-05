'use client';

import { useState } from 'react';
import { X } from 'lucide-react';

interface DisconnectModalProps {
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export function DisconnectModal({ onConfirm, onClose }: DisconnectModalProps) {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    setIsPending(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Disconnect failed');
      setIsPending(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (!isPending && e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleEscape = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && !isPending) {
      onClose();
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 bg-black/30 z-40"
        onClick={handleBackdropClick}
        onKeyDown={handleEscape}
        role="presentation"
      />
      <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
        <div className="bg-surface rounded-lg shadow-floating max-w-md w-full">
          <div className="flex items-center justify-between p-6 border-b border-line">
            <h2 className="text-lg font-semibold text-ink">Disconnect Gmail</h2>
            <button
              onClick={onClose}
              disabled={isPending}
              className="p-1 hover:bg-surface-muted rounded transition-colors disabled:opacity-50"
              aria-label="Close"
            >
              <X size={20} className="text-muted" />
            </button>
          </div>

          <div className="p-6">
            <p className="text-sm text-ink-soft mb-4">
              This will disconnect your Gmail account. Your emails and drafts will be preserved, but you won&apos;t be able to use the app until you reconnect.
            </p>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-xs text-red-700">{error}</p>
              </div>
            )}
          </div>

          <div className="flex gap-3 px-6 py-4 border-t border-line bg-surface-muted">
            <button
              onClick={onClose}
              disabled={isPending}
              className="flex-1 px-4 py-2 rounded-lg border border-line text-ink font-medium text-sm hover:bg-surface disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirm}
              disabled={isPending}
              className="flex-1 px-4 py-2 rounded-lg bg-terracotta text-paper font-medium text-sm hover:bg-terracotta-hover disabled:opacity-50 transition-colors"
            >
              {isPending ? 'Disconnecting...' : 'Disconnect'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
