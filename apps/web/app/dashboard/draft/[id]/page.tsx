'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Draft, Thread } from '@/lib/types';
import { api, APIError } from '@/lib/api';
import { useAutosave } from '@/hooks/useAutosave';
import Link from 'next/link';

const READ_ONLY_STATUSES = ['sent', 'discarded', 'sending'];

export default function DraftPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const draftId = params.id;

  const [draft, setDraft] = useState<Draft | null>(null);
  const [thread, setThread] = useState<Thread | null>(null);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const [isDiscarding, setIsDiscarding] = useState(false);

  const { saveState, warnings, debouncedSave } = useAutosave({
    onSave: async (data) => {
      try {
        const updated = await api.drafts.update(draftId, {
          subject: data.subject,
          body: data.body,
        });
        return { warnings: updated.warnings || [] };
      } catch (err) {
        if (err instanceof APIError && err.status === 409) {
          const reloaded = await api.drafts.list(draft?.thread_id || '').then(
            (drafts) => drafts.find((d) => d.id === draftId)
          );
          if (reloaded && READ_ONLY_STATUSES.includes(reloaded.status)) {
            setDraft(reloaded);
          }
        }
        throw err;
      }
    },
  });

  useEffect(() => {
    const loadDraft = async () => {
      try {
        const list = await api.drafts.list(params.id);
        const foundDraft = list[0];
        if (!foundDraft) {
          throw new Error('Draft not found');
        }
        setDraft(foundDraft);
        setSubject(foundDraft.subject);
        setBody(foundDraft.body);

        const threadData = await api.threads.get(foundDraft.thread_id);
        setThread(threadData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load draft');
      } finally {
        setLoading(false);
      }
    };

    loadDraft();
  }, [params.id]);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (saveState === 'saving' || saveState === 'failed') {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [saveState]);

  const handleSubjectChange = (value: string) => {
    setSubject(value);
    if (!READ_ONLY_STATUSES.includes(draft?.status || '')) {
      debouncedSave(value, body);
    }
  };

  const handleBodyChange = (value: string) => {
    setBody(value);
    if (!READ_ONLY_STATUSES.includes(draft?.status || '')) {
      debouncedSave(subject, value);
    }
  };

  const handleDiscard = async () => {
    if (!draft) return;
    setIsDiscarding(true);
    try {
      await api.drafts.discard(draft.id);
      router.push(`/dashboard/thread/${draft.thread_id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to discard draft');
      setIsDiscarding(false);
    }
  };

  const handleRetry = async () => {
    if (saveState === 'failed' && draft) {
      debouncedSave(subject, body);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-600">Loading draft...</div>
      </div>
    );
  }

  if (error || !draft || !thread) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-red-600">{error || 'Draft not found'}</div>
      </div>
    );
  }

  const isReadOnly = READ_ONLY_STATUSES.includes(draft.status);
  const statusBanner =
    draft.status === 'sent'
      ? `Sent on ${new Date(draft.sent_at || '').toLocaleString()}`
      : draft.status === 'discarded'
        ? 'This draft was discarded'
        : draft.status === 'sending'
          ? 'Send in progress or unconfirmed'
          : null;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <Link
            href={`/dashboard/thread/${thread.id}`}
            className="text-blue-600 hover:underline mb-4 block"
          >
            ← Back to {thread.subject}
          </Link>
        </div>

        {isReadOnly && statusBanner && (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-md text-blue-800">
            {statusBanner}
          </div>
        )}

        {warnings.length > 0 && (
          <div className="mb-6 flex flex-wrap gap-2">
            {warnings.map((warning, idx) => (
              <div
                key={idx}
                className="px-3 py-1 bg-amber-100 text-amber-800 rounded-full text-sm"
              >
                {warning}
              </div>
            ))}
          </div>
        )}

        {draft.to_addr && (
          <div className="mb-4 p-3 bg-gray-100 rounded-md text-sm">
            <strong>To:</strong> {draft.to_addr}
          </div>
        )}

        <div className="bg-white rounded-lg shadow-sm p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Subject
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => handleSubjectChange(e.target.value)}
              disabled={isReadOnly}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Message
            </label>
            <textarea
              value={body}
              onChange={(e) => handleBodyChange(e.target.value)}
              disabled={isReadOnly}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 h-64"
              style={{ whiteSpace: 'pre-wrap', wordWrap: 'break-word' }}
            />
          </div>

          {!isReadOnly && (
            <div className="flex items-center justify-between pt-4 border-t">
              <div className="text-sm">
                {saveState === 'saving' && (
                  <span className="text-gray-600">Saving…</span>
                )}
                {saveState === 'idle' && (
                  <span className="text-green-600">Saved</span>
                )}
                {saveState === 'failed' && (
                  <span className="text-red-600">Save failed</span>
                )}
              </div>

              <div className="flex gap-2">
                {saveState === 'failed' && (
                  <button
                    onClick={handleRetry}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                  >
                    Retry
                  </button>
                )}

                {draft.status === 'draft' && (
                  <button
                    onClick={() => setShowDiscardConfirm(true)}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
                  >
                    Discard
                  </button>
                )}

                <button
                  disabled
                  className="px-4 py-2 bg-gray-300 text-gray-500 rounded-md cursor-not-allowed"
                >
                  Send (Coming soon)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {showDiscardConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-lg p-6 max-w-sm">
            <h2 className="text-lg font-semibold mb-4">Discard draft?</h2>
            <p className="text-gray-600 mb-6">
              You can&apos;t undo this. The draft will be permanently deleted.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDiscardConfirm(false)}
                disabled={isDiscarding}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDiscard}
                disabled={isDiscarding}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
              >
                {isDiscarding ? 'Discarding...' : 'Discard'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
