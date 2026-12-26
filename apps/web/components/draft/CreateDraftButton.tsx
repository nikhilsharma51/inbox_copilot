
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FilePenLine, LoaderCircle, AlertCircle } from 'lucide-react';
import { api } from '@/lib/api';

export function CreateDraftButton({ threadId }: { threadId: string }) {
  const router = useRouter();

  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreateDraft = async () => {
    if (creating) return;

    setCreating(true);
    setError(null);

    try {
      const draft = await api.drafts.create(threadId, 'Please draft a reply');
      router.push(`/dashboard/draft/${draft.id}`);

    } catch (err) {
      console.error('Failed to create draft:', err);
      setError(
        err instanceof Error ? err.message : 'Something went wrong. Please try again.'
      );
      setCreating(false);
    }
    setCreating(false);
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleCreateDraft}
        disabled={creating}
        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-control bg-forest px-4 py-2.5 text-sm font-medium text-surface shadow-sm transition-all duration-150 hover:bg-forest-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 focus-visible:ring-offset-surface-muted disabled:cursor-not-allowed disabled:opacity-60"
      >
        {creating ? (
          <>
            <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
            Creating draft...
          </>
        ) : (
          <>
            <FilePenLine size={16} strokeWidth={1.8} aria-hidden="true" />
            Create a reply draft
          </>
        )}
      </button>

      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 text-xs leading-relaxed text-terracotta"
        >
          <AlertCircle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}
