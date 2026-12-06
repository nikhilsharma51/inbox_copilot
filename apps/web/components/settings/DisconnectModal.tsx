
'use client';

import { useState } from 'react';
import { X, Unplug } from 'lucide-react';

interface DisconnectModalProps {
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export function DisconnectModal({
  onConfirm,
  onClose,
}: DisconnectModalProps) {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    if (isPending) return;

    setIsPending(true);
    setError(null);

    try {
      await onConfirm();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to disconnect Gmail. Please try again.'
      );
      setIsPending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">

      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
        onClick={() => !isPending && onClose()}
        aria-hidden="true"
      />

      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="disconnect-title"
        className="relative z-10 w-full max-w-md rounded-2xl border border-line bg-white p-6 shadow-2xl"
      >

        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50">
              <Unplug size={20} className="text-terracotta" />
            </div>

            <h2
              id="disconnect-title"
              className="text-lg font-semibold text-[#263B32]"
            >
              Disconnect Gmail
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            aria-label="Close dialog"
            className="rounded-lg p-2 text-[#858B80] hover:bg-white-muted disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mb-6">
          <p className="text-sm leading-relaxed text-[#263B32]-soft">
            Are you sure you want to disconnect your Gmail account?
          </p>

          <p className="mt-3 text-sm leading-relaxed text-[#263B32]-soft">
            Your connected email account will be disconnected.
            You may lose access to Gmail-related features until
            you reconnect it.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <div className="flex gap-3 border-t border-line pt-5">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="flex-1 rounded-xl border border-line px-4 py-2.5 text-sm font-medium text-[#263B32] transition-colors hover:bg-white-muted disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={isPending}
            className="flex-1 rounded-xl bg-terracotta px-4 py-2.5 text-sm font-medium text-white transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPending ? 'Disconnecting...' : 'Disconnect'}
          </button>
        </div>
      </div>
    </div>
  );
}
