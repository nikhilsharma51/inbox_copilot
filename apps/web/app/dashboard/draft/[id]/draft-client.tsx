
'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
    AlertCircle,
    ArrowLeft,
    Check,
    ChevronRight,
    Clock,
    FileText,
    LoaderCircle,
    Send,
    Trash2,
    X,
} from 'lucide-react';
import { Draft, Thread } from '@/lib/types';
import { api, APIError } from '@/lib/api';
import { useAutosave } from '@/hooks/useAutosave';
import { useSendFlow } from '@/hooks/useSendFlow';
import Link from 'next/link';

const READ_ONLY_STATUSES = ['sent', 'discarded', 'sending'];

export default function DraftClient() {
    const params = useParams<{ id: string }>();
    const router = useRouter();
    const draftId = params.id;

    const [draft, setDraft] = useState<Draft | null>(null);
    const [thread, setThread] = useState<Thread | null>(null);
    const [subject, setSubject] = useState('');
    const [body, setBody] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
    const [isDiscarding, setIsDiscarding] = useState(false);
    const [loadVersion, setLoadVersion] = useState(0);

    const modalRef = useRef<HTMLDivElement>(null);

    const { saveState, warnings, hasPlaceholder, debouncedSave, flushSave } =
        useAutosave({
            onSave: async (data) => {
                try {
                    const updated = await api.drafts.update(draftId, {
                        subject: data.subject,
                        body: data.body,
                    });

                    return { warnings: updated.warnings || [] };
                } catch (err) {
                    if (err instanceof APIError && err.status === 409) {
                        const reloaded = await api.drafts.list(
                            draft?.thread_id || ''
                        ).then((drafts) => drafts.find((item) => item.id === draftId));

                        if (reloaded && READ_ONLY_STATUSES.includes(reloaded.status)) {
                            setDraft(reloaded);
                        }
                    }

                    throw err;
                }
            },
        });

    const sendFlow = useSendFlow({
        draftId,
        draft: draft || ({} as Draft),
        onFlushPendingSave: flushSave,
        onSuccess: () => {
            router.push(`/dashboard/thread/${draft?.thread_id}`);
        },
    });

    useEffect(() => {
        let cancelled = false;

        const loadDraft = async () => {
            setLoading(true);
            setError(null);

            try {
                const foundDraft = await api.drafts.get(draftId);
                const threadData = await api.threads.get(foundDraft.thread_id);

                if (cancelled) return;

                setDraft(foundDraft);
                setSubject(foundDraft.subject);
                setBody(foundDraft.body);
                setThread(threadData);
            } catch (err) {
                if (cancelled) return;

                setError(
                    err instanceof Error ? err.message : 'Failed to load draft'
                );
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        loadDraft();

        return () => {
            cancelled = true;
        };
    }, [draftId, loadVersion]);

    useEffect(() => {
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            if (saveState === 'saving' || saveState === 'failed') {
                e.preventDefault();
                e.returnValue = '';
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);

        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
        };
    }, [saveState]);

    useEffect(() => {
        if (
            sendFlow.sendState === 'confirming' ||
            sendFlow.sendState === 'sending' ||
            sendFlow.sendState === 'error' ||
            showDiscardConfirm
        ) {
            modalRef.current?.focus();
        }
    }, [sendFlow.sendState, showDiscardConfirm]);

    useEffect(() => {
        const handleEscape = (event: globalThis.KeyboardEvent) => {
            if (event.key !== 'Escape') return;

            if (sendFlow.sendState === 'confirming') {
                sendFlow.closeModal();
                return;
            }

            if (sendFlow.sendState === 'error') {
                sendFlow.closeModal();
                return;
            }

            if (showDiscardConfirm && !isDiscarding) {
                setShowDiscardConfirm(false);
                setActionError(null);
            }
        };

        window.addEventListener('keydown', handleEscape);

        return () => {
            window.removeEventListener('keydown', handleEscape);
        };
    }, [
        sendFlow.sendState,
        sendFlow.closeModal,
        showDiscardConfirm,
        isDiscarding,
    ]);

    const handleSubjectChange = (value: string) => {
        setSubject(value);
        setActionError(null);

        if (!READ_ONLY_STATUSES.includes(draft?.status || '')) {
            debouncedSave(value, body);
        }
    };

    const handleBodyChange = (value: string) => {
        setBody(value);
        setActionError(null);

        if (!READ_ONLY_STATUSES.includes(draft?.status || '')) {
            debouncedSave(subject, value);
        }
    };

    const handleDiscard = async () => {
        if (!draft || isDiscarding) return;

        setIsDiscarding(true);
        setActionError(null);

        try {
            await api.drafts.discard(draft.id);
            router.push(`/dashboard/thread/${draft.thread_id}`);
        } catch (err) {
            setActionError(
                err instanceof Error ? err.message : 'Failed to discard draft'
            );
            setIsDiscarding(false);
        }
    };

    const handleRetry = () => {
        if (saveState === 'failed' && draft) {
            debouncedSave(subject, body);
        }
    };

    const handleModalKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'Escape' && sendFlow.sendState === 'confirming') {
            sendFlow.closeModal();
        }
    };

    const isSendDisabled =
        !draft ||
        draft.status !== 'draft' ||
        hasPlaceholder(body) ||
        saveState === 'saving' ||
        saveState === 'failed' ||
        sendFlow.sendState !== 'idle';

    if (loading) {
        return (
            <main className="flex min-h-full flex-1 items-center justify-center bg-paper px-5 py-12">
                <div className="flex flex-col items-center gap-4">
                    <LoaderCircle
                        size={26}
                        className="animate-spin text-[#354F42]"
                        aria-hidden="true"
                    />
                    <p className="text-sm text-[#263B32]-soft">Loading your draft...</p>
                </div>
            </main>
        );
    }

    if (error || !draft || !thread) {
        return (
            <main className="flex min-h-full flex-1 items-center justify-center bg-paper px-5 py-12">
                <div className="w-full max-w-md rounded-card border border-line bg-white p-8 text-center shadow-sm">
                    <div className="mx-auto mb-4 flex size-11 items-center justify-center rounded-full bg-cream text-terracotta">
                        <AlertCircle size={20} aria-hidden="true" />
                    </div>

                    <h2 className="text-base font-semibold text-[#263B32]">
                        Unable to open draft
                    </h2>

                    <p className="mt-2 text-sm leading-relaxed text-[#263B32]-soft">
                        {error || 'Draft not found.'}
                    </p>

                    <div className="mt-6 flex justify-center gap-3">
                        <button
                            type="button"
                            onClick={() => router.back()}
                            className="rounded-control border border-line px-4 py-2 text-sm font-medium text-[#263B32]-soft transition-colors hover:bg-white-muted"
                        >
                            Go back
                        </button>

                        <button
                            type="button"
                            onClick={() => setLoadVersion((prev) => prev + 1)}
                            className="rounded-control bg-forest px-4 py-2 text-sm font-medium text-surface transition-colors hover:bg-forest-hover"
                        >
                            Try again
                        </button>
                    </div>
                </div>
            </main>
        );
    }

    const isReadOnly = READ_ONLY_STATUSES.includes(draft.status);

    const sentDate = draft.sent_at
        ? new Date(draft.sent_at).toLocaleString()
        : null;

    const statusBanner =
        draft.status === 'sent'
            ? sentDate
                ? `Sent on ${sentDate}`
                : 'This email has been sent.'
            : draft.status === 'discarded'
                ? 'This draft was discarded.'
                : draft.status === 'sending'
                    ? 'Send in progress or awaiting confirmation.'
                    : null;

    const saveStatus = {
        saving: {
            label: 'Saving changes...',
            icon: LoaderCircle,
            style: 'text-[#858B80]',
        },
        idle: {
            label: 'All changes saved',
            icon: Check,
            style: 'text-[#354F42]',
        },
        failed: {
            label: 'Unable to save changes',
            icon: AlertCircle,
            style: 'text-terracotta',
        },
    }[saveState];

    const SaveIcon = saveStatus.icon;

    return (
        <main className="min-h-full flex-1 bg-paper px-5 py-8 md:px-8 md:py-10">
            <div className="mx-auto max-w-3xl">
                <div className="mb-7">
                    <Link
                        href={`/dashboard/thread/${thread.id}`}
                        className="group inline-flex items-center gap-2 text-sm font-medium text-[#263B32]-soft transition-colors hover:text-[#354F42]"
                    >
                        <ArrowLeft
                            size={16}
                            className="transition-transform group-hover:-translate-x-0.5"
                            aria-hidden="true"
                        />
                        Back to conversation
                    </Link>

                    <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
                        <div>
                            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#858B80]">
                                <FileText size={14} aria-hidden="true" />
                                Email draft
                            </div>

                            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#263B32]">
                                {draft.status === 'sent'
                                    ? 'Sent email'
                                    : draft.status === 'discarded'
                                        ? 'Discarded draft'
                                        : 'Compose reply'}
                            </h1>

                            <p className="mt-1 text-sm text-[#263B32]-soft">
                                {thread.subject || 'Untitled conversation'}
                            </p>
                        </div>

                        <span
                            className={`rounded-control px-3 py-1.5 text-xs font-semibold capitalize ${draft.status === 'draft'
                                    ? 'bg-sage text-[#354F42]'
                                    : draft.status === 'sent'
                                        ? 'bg-white-muted text-[#263B32]-soft'
                                        : draft.status === 'discarded'
                                            ? 'bg-white-muted text-[#858B80]'
                                            : 'bg-cream text-terracotta'
                                }`}
                        >
                            {draft.status}
                        </span>
                    </div>
                </div>

                {isReadOnly && statusBanner && (
                    <div className="mb-5 flex items-start gap-3 rounded-control border border-line bg-white p-4">
                        <Clock
                            size={17}
                            className="mt-0.5 shrink-0 text-[#263B32]-soft"
                            aria-hidden="true"
                        />
                        <p className="text-sm leading-relaxed text-[#263B32]-soft">
                            {statusBanner}
                        </p>
                    </div>
                )}

                {sendFlow.errorType === 'reconnect_needed' && (
                    <div className="mb-5 flex items-start gap-3 rounded-control border border-terracotta/20 bg-cream p-4">
                        <AlertCircle
                            size={17}
                            className="mt-0.5 shrink-0 text-terracotta"
                            aria-hidden="true"
                        />
                        <div className="text-sm leading-relaxed text-terracotta">
                            {sendFlow.errorMessage}
                            <Link
                                href="/dashboard/settings"
                                className="ml-1 font-semibold underline underline-offset-2"
                            >
                                Reconnect Gmail
                            </Link>
                        </div>
                    </div>
                )}

                {warnings.length > 0 && (
                    <div className="mb-5 rounded-control border border-terracotta/20 bg-cream p-4">
                        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-terracotta">
                            <AlertCircle size={16} aria-hidden="true" />
                            Review before sending
                        </div>

                        <div className="flex flex-wrap gap-2">
                            {warnings.map((warning, index) => (
                                <span
                                    key={index}
                                    className="rounded-control bg-white/70 px-2.5 py-1 text-xs text-terracotta"
                                >
                                    {warning}
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                <section className="overflow-hidden rounded-card border border-line bg-white shadow-sm">
                    {draft.to_addr && (
                        <div className="border-b border-line px-5 py-4 md:px-7">
                            <div className="flex items-center gap-3">
                                <span className="w-16 shrink-0 text-xs font-semibold uppercase tracking-wide text-[#858B80]">
                                    To
                                </span>
                                <p className="min-w-0 break-all text-sm text-[#263B32]">
                                    {draft.to_addr}
                                </p>
                            </div>
                        </div>
                    )}

                    <div className="space-y-6 p-5 md:p-7">
                        <div>
                            <label
                                htmlFor="draft-subject"
                                className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#858B80]"
                            >
                                Subject
                            </label>

                            <input
                                id="draft-subject"
                                type="text"
                                value={subject}
                                onChange={(e) => handleSubjectChange(e.target.value)}
                                disabled={isReadOnly}
                                placeholder="Enter email subject"
                                className="w-full rounded-control border border-line bg-white-muted/50 px-4 py-3 text-sm font-medium text-[#263B32] outline-none transition-colors placeholder:text-[#858B80] focus:border-forest focus:ring-2 focus:ring-forest/10 disabled:cursor-not-allowed disabled:bg-white-muted disabled:text-[#263B32]-soft"
                            />
                        </div>

                        <div>
                            <div className="mb-2 flex items-center justify-between gap-3">
                                <label
                                    htmlFor="draft-body"
                                    className="block text-xs font-semibold uppercase tracking-wide text-[#858B80]"
                                >
                                    Message
                                </label>

                                {!isReadOnly && (
                                    <span className="text-xs text-[#858B80]">
                                        Your reply
                                    </span>
                                )}
                            </div>

                            <textarea
                                id="draft-body"
                                value={body}
                                onChange={(e) => handleBodyChange(e.target.value)}
                                disabled={isReadOnly}
                                placeholder="Write your reply..."
                                className="min-h-[360px] w-full resize-y rounded-control border border-line bg-white-muted/30 px-4 py-4 text-sm leading-7 text-[#263B32] outline-none transition-colors placeholder:text-[#858B80] focus:border-forest focus:ring-2 focus:ring-forest/10 disabled:cursor-not-allowed disabled:bg-white-muted disabled:text-[#263B32]-soft"
                                style={{
                                    whiteSpace: 'pre-wrap',
                                    overflowWrap: 'break-word',
                                }}
                            />
                        </div>

                        {!isReadOnly && (
                            <div className="flex flex-col gap-4 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex min-h-6 items-center gap-2">
                                    <SaveIcon
                                        size={15}
                                        className={`${saveStatus.style} ${saveState === 'saving' ? 'animate-spin' : ''
                                            }`}
                                        aria-hidden="true"
                                    />

                                    <span className={`text-xs font-medium ${saveStatus.style}`}>
                                        {saveStatus.label}
                                    </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                    {saveState === 'failed' && (
                                        <button
                                            type="button"
                                            onClick={handleRetry}
                                            className="rounded-control border border-line px-4 py-2.5 text-sm font-medium text-[#263B32]-soft transition-colors hover:bg-white-muted"
                                        >
                                            Retry save
                                        </button>
                                    )}

                                    {draft.status === 'draft' && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setActionError(null);
                                                setShowDiscardConfirm(true);
                                            }}
                                            className="inline-flex items-center gap-2 rounded-control px-4 py-2.5 text-sm font-medium text-terracotta transition-colors hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
                                        >
                                            <Trash2 size={15} aria-hidden="true" />
                                            Discard
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        onClick={sendFlow.openConfirmation}
                                        disabled={isSendDisabled}
                                        title={
                                            hasPlaceholder(body)
                                                ? 'Remove [[...]] placeholders before sending'
                                                : ''
                                        }
                                        className="inline-flex items-center justify-center gap-2 rounded-control bg-forest px-5 py-2.5 text-sm font-semibold text-surface shadow-sm transition-colors hover:bg-forest-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        <Send size={15} aria-hidden="true" />
                                        Send email
                                    </button>
                                </div>
                            </div>
                        )}

                        {actionError && (
                            <p
                                role="alert"
                                className="flex items-start gap-2 text-sm text-terracotta"
                            >
                                <AlertCircle
                                    size={16}
                                    className="mt-0.5 shrink-0"
                                    aria-hidden="true"
                                />
                                {actionError}
                            </p>
                        )}

                        {isReadOnly && (
                            <div className="border-t border-line pt-4">
                                <p className="text-xs text-[#858B80]">
                                    This draft is read-only. Editing and sending are unavailable.
                                </p>
                            </div>
                        )}
                    </div>
                </section>
            </div>

            {(sendFlow.sendState === 'confirming' ||
                sendFlow.sendState === 'sending') && (
                    <div
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
                        onClick={
                            sendFlow.sendState === 'confirming'
                                ? sendFlow.closeModal
                                : undefined
                        }
                    >
                        <div
                            ref={modalRef}
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="send-confirm-title"
                            tabIndex={-1}
                            onClick={(e) => e.stopPropagation()}
                            onKeyDown={handleModalKeyDown}
                            className="w-full max-w-md rounded-card border border-line bg-white p-6 shadow-xl outline-none sm:p-7"
                        >
                            <div className="mb-5 flex items-start justify-between gap-4">
                                <div>
                                    <div className="mb-3 flex size-10 items-center justify-center rounded-full bg-sage text-[#354F42]">
                                        <Send size={18} aria-hidden="true" />
                                    </div>

                                    <h2
                                        id="send-confirm-title"
                                        className="text-lg font-semibold text-[#263B32]"
                                    >
                                        Send this email?
                                    </h2>

                                    <p className="mt-1 text-sm text-[#263B32]-soft">
                                        Review the details before sending.
                                    </p>
                                </div>

                                {sendFlow.sendState === 'confirming' && (
                                    <button
                                        type="button"
                                        onClick={sendFlow.closeModal}
                                        aria-label="Close confirmation"
                                        className="flex size-8 items-center justify-center rounded-control text-[#858B80] transition-colors hover:bg-white-muted hover:text-[#263B32]"
                                    >
                                        <X size={17} aria-hidden="true" />
                                    </button>
                                )}
                            </div>

                            {draft.to_addr && (
                                <div className="mb-3 rounded-control bg-white-muted p-3">
                                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[#858B80]">
                                        Recipient
                                    </p>
                                    <p className="break-all text-sm text-[#263B32]">
                                        {draft.to_addr}
                                    </p>
                                </div>
                            )}

                            <div className="mb-3 rounded-control bg-white-muted p-3">
                                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[#858B80]">
                                    Subject
                                </p>
                                <p className="break-words text-sm font-medium text-[#263B32]">
                                    {subject || '(No subject)'}
                                </p>
                            </div>

                            <div className="mb-4 max-h-40 overflow-y-auto rounded-control bg-white-muted p-3">
                                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[#858B80]">
                                    Message preview
                                </p>
                                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[#263B32]">
                                    {body}
                                </p>
                            </div>

                            {warnings.length > 0 && (
                                <div className="mb-5 space-y-2 rounded-control border border-terracotta/20 bg-cream p-3">
                                    <p className="text-xs font-semibold text-terracotta">
                                        Warnings
                                    </p>

                                    {warnings.map((warning, index) => (
                                        <p
                                            key={index}
                                            className="text-xs leading-relaxed text-terracotta"
                                        >
                                            {warning}
                                        </p>
                                    ))}
                                </div>
                            )}

                            <div className="flex flex-col-reverse gap-2 sm:flex-row">
                                <button
                                    type="button"
                                    onClick={sendFlow.closeModal}
                                    disabled={sendFlow.sendState === 'sending'}
                                    className="flex-1 rounded-control border border-line px-4 py-2.5 text-sm font-medium text-[#263B32]-soft transition-colors hover:bg-white-muted disabled:opacity-50"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="button"
                                    onClick={sendFlow.handleSend}
                                    disabled={sendFlow.sendState === 'sending'}
                                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-control bg-forest px-4 py-2.5 text-sm font-semibold text-surface transition-colors hover:bg-forest-hover disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {sendFlow.sendState === 'sending' ? (
                                        <>
                                            <LoaderCircle
                                                size={16}
                                                className="animate-spin"
                                                aria-hidden="true"
                                            />
                                            Sending...
                                        </>
                                    ) : (
                                        <>
                                            <Send size={15} aria-hidden="true" />
                                            Confirm send
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

            {sendFlow.sendState === 'error' && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
                    onClick={sendFlow.closeModal}
                >
                    <div
                        ref={modalRef}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="send-error-title"
                        tabIndex={-1}
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={handleModalKeyDown}
                        className="w-full max-w-md rounded-card border border-line bg-white p-6 shadow-xl outline-none sm:p-7"
                    >
                        <div className="mb-5 flex size-10 items-center justify-center rounded-full bg-cream text-terracotta">
                            <AlertCircle size={19} aria-hidden="true" />
                        </div>

                        <h2
                            id="send-error-title"
                            className="text-lg font-semibold text-[#263B32]"
                        >
                            Email sending needs attention
                        </h2>

                        <p className="mt-2 text-sm leading-relaxed text-[#263B32]-soft">
                            {sendFlow.errorMessage}
                        </p>

                        {sendFlow.ambiguousState?.draftStatus === 'sending' && (
                            <div className="mt-4 rounded-control border border-terracotta/20 bg-cream p-3">
                                <p className="text-sm font-medium text-terracotta">
                                    Sending status is uncertain.
                                </p>
                                <p className="mt-1 text-xs leading-relaxed text-terracotta">
                                    Check your Sent folder before retrying. If the email was sent,
                                    mark it as sent to avoid sending a duplicate.
                                </p>
                            </div>
                        )}

                        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                            {sendFlow.ambiguousState?.draftStatus === 'draft' && (
                                <button
                                    type="button"
                                    onClick={sendFlow.handleRetry}
                                    className="flex-1 rounded-control bg-forest px-4 py-2.5 text-sm font-semibold text-surface transition-colors hover:bg-forest-hover"
                                >
                                    Retry sending
                                </button>
                            )}

                            {sendFlow.ambiguousState?.draftStatus === 'sending' && (
                                <>
                                    <button
                                        type="button"
                                        onClick={sendFlow.handleMarkSent}
                                        className="flex-1 rounded-control bg-forest px-4 py-2.5 text-sm font-semibold text-surface transition-colors hover:bg-forest-hover"
                                    >
                                        Mark as sent
                                    </button>

                                    <button
                                        type="button"
                                        onClick={sendFlow.handleRetry}
                                        className="flex-1 rounded-control border border-line px-4 py-2.5 text-sm font-medium text-[#263B32]-soft transition-colors hover:bg-white-muted"
                                    >
                                        Retry
                                    </button>
                                </>
                            )}

                            {!sendFlow.ambiguousState && (
                                <button
                                    type="button"
                                    onClick={sendFlow.closeModal}
                                    className="flex-1 rounded-control bg-white-muted px-4 py-2.5 text-sm font-medium text-[#263B32] transition-colors hover:bg-sage"
                                >
                                    Close
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {showDiscardConfirm && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
                    onClick={
                        isDiscarding
                            ? undefined
                            : () => {
                                setShowDiscardConfirm(false);
                                setActionError(null);
                            }
                    }
                >
                    <div
                        ref={modalRef}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="discard-title"
                        tabIndex={-1}
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-sm rounded-card border border-line bg-white p-6 shadow-xl outline-none"
                    >
                        <div className="mb-4 flex size-10 items-center justify-center rounded-full bg-cream text-terracotta">
                            <Trash2 size={18} aria-hidden="true" />
                        </div>

                        <h2
                            id="discard-title"
                            className="text-lg font-semibold text-[#263B32]"
                        >
                            Discard this draft?
                        </h2>

                        <p className="mt-2 text-sm leading-relaxed text-[#263B32]-soft">
                            This action cannot be undone. The draft will be permanently
                            discarded.
                        </p>

                        {actionError && (
                            <p
                                role="alert"
                                className="mt-4 text-sm leading-relaxed text-terracotta"
                            >
                                {actionError}
                            </p>
                        )}

                        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row">
                            <button
                                type="button"
                                onClick={() => {
                                    setShowDiscardConfirm(false);
                                    setActionError(null);
                                }}
                                disabled={isDiscarding}
                                className="flex-1 rounded-control border border-line px-4 py-2.5 text-sm font-medium text-[#263B32]-soft transition-colors hover:bg-white-muted disabled:opacity-50"
                            >
                                Keep draft
                            </button>

                            <button
                                type="button"
                                onClick={handleDiscard}
                                disabled={isDiscarding}
                                className="flex-1 inline-flex items-center justify-center gap-2 rounded-control bg-terracotta px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {isDiscarding ? (
                                    <>
                                        <LoaderCircle
                                            size={15}
                                            className="animate-spin"
                                            aria-hidden="true"
                                        />
                                        Discarding...
                                    </>
                                ) : (
                                    'Discard draft'
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}
