'use client';

import { useState } from 'react';
import { X } from 'lucide-react';

interface DeleteAccountModalProps {
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export function DeleteAccountModal({ onConfirm, onClose }: DeleteAccountModalProps) {
  const [isChecked, setIsChecked] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    if (!isChecked) return;
    
    setIsPending(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
      setIsPending(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (!isPending && e.target === e.currentTarget) {
      setIsChecked(false);
      onClose();
    }
  };

  const handleEscape = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && !isPending) {
      setIsChecked(false);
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
        <div className="bg-white rounded-lg shadow-floating max-w-md w-full">
          <div className="flex items-center justify-between p-6 border-b border-line">
            <h2 className="text-lg font-semibold text-[#263B32]">Delete Account</h2>
            <button
              onClick={() => {
                setIsChecked(false);
                onClose();
              }}
              disabled={isPending}
              className="p-1 hover:bg-white-muted rounded transition-colors disabled:opacity-50"
              aria-label="Close"
            >
              <X size={20} className="text-[#858B80]" />
            </button>
          </div>

          <div className="p-6">
            <p className="text-sm text-red-700 font-medium mb-4">
              This action is permanent and cannot be undone.
            </p>
            <p className="text-sm text-[#263B32]-soft mb-6">
              Your account and all associated data (emails, drafts, categories) will be permanently deleted.
            </p>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-xs text-red-700">{error}</p>
              </div>
            )}

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isChecked}
                onChange={(e) => setIsChecked(e.target.checked)}
                disabled={isPending}
                className="mt-1"
              />
              <span className="text-sm text-[#263B32]-soft">
                I understand this is permanent and will delete all my data
              </span>
            </label>
          </div>

          <div className="flex gap-3 px-6 py-4 border-t border-line bg-white-muted">
            <button
              onClick={() => {
                setIsChecked(false);
                onClose();
              }}
              disabled={isPending}
              className="flex-1 px-4 py-2 rounded-lg border border-line text-[#263B32] font-medium text-sm hover:bg-white disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirm}
              disabled={!isChecked || isPending}
              className="flex-1 px-4 py-2 rounded-lg bg-red-600 text-white font-medium text-sm hover:bg-red-700 disabled:opacity-50 transition-colors"
            >
              {isPending ? 'Deleting...' : 'Delete Account'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
