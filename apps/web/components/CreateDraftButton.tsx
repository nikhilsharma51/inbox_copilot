'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

export function CreateDraftButton({ threadId }: { threadId: string }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);

  const handleCreateDraft = async () => {
    setCreating(true);
    try {
      const draft = await api.drafts.create(threadId, 'Please draft a reply');
      console.log('Draft created:', draft);
      router.push(`/dashboard/draft/${draft.id}`);
    } catch (err) {
      console.error('Failed to create draft:', err);
      alert('Failed to create draft: ' + (err instanceof Error ? err.message : 'Unknown error'));
    } finally {
      setCreating(false);
    }
  };

  return (
    <button
      onClick={handleCreateDraft}
      disabled={creating}
      className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
    >
      {creating ? 'Creating draft...' : 'Reply (Create Draft)'}
    </button>
  );
}
