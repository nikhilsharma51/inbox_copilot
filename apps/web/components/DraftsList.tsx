'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Draft } from '@/lib/types';

export function DraftsList({ threadId }: { threadId: string }) {
  const router = useRouter();
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDrafts = async () => {
      try {
        const list = await api.drafts.list(threadId);
        setDrafts(list);
      } catch (err) {
        console.error('Failed to load drafts:', err);
      } finally {
        setLoading(false);
      }
    };

    loadDrafts();
  }, [threadId]);

  if (loading) {
    return <div className="text-sm text-gray-500">Loading drafts...</div>;
  }

  if (drafts.length === 0) {
    return <div className="text-sm text-gray-500">No drafts yet. Click &quot;Reply&quot; to create one.</div>;
  }

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium text-gray-700">Drafts ({drafts.length})</h3>
      {drafts.map((draft) => (
        <div
          key={draft.id}
          onClick={() => router.push(`/dashboard/draft/${draft.id}`)}
          className="p-4 bg-white border border-gray-200 rounded-md hover:border-blue-300 cursor-pointer"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">{draft.subject || '(no subject)'}</span>
            <span className={`text-xs px-2 py-1 rounded-full ${
              draft.status === 'draft' ? 'bg-yellow-100 text-yellow-800' :
              draft.status === 'sent' ? 'bg-green-100 text-green-800' :
              draft.status === 'discarded' ? 'bg-gray-100 text-gray-600' :
              'bg-blue-100 text-blue-800'
            }`}>
              {draft.status}
            </span>
          </div>
          <p className="text-sm text-gray-600 line-clamp-2">{draft.body}</p>
          {draft.warnings && draft.warnings.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {draft.warnings.map((warning, idx) => (
                <span key={idx} className="text-xs px-2 py-0.5 bg-amber-100 text-amber-700 rounded">
                  {warning}
                </span>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
