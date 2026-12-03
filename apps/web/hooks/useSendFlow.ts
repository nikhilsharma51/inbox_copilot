import { useCallback, useRef, useState } from 'react';
import { Draft } from '@/lib/types';
import { api, APIError } from '@/lib/api';

export type SendFlowState = 'idle' | 'confirming' | 'sending' | 'sent' | 'error';
export type ErrorType =
  | 'already_sent'
  | 'send_cap'
  | 'placeholders'
  | 'reconnect_needed'
  | 'ambiguous';

export interface AmbiguousFailureState {
  draftStatus: 'draft' | 'sending' | 'sent';
  originalError: string;
}

interface UseSendFlowOptions {
  draftId: string;
  draft: Draft;
  onFlushPendingSave: () => Promise<void>;
  onSuccess: () => void;
}

export function useSendFlow(options: UseSendFlowOptions) {
  const { draftId, draft, onFlushPendingSave, onSuccess } = options;
  const [sendState, setSendState] = useState<SendFlowState>('idle');
  const [errorType, setErrorType] = useState<ErrorType | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [ambiguousState, setAmbiguousState] = useState<AmbiguousFailureState | null>(null);
  const requestCounterRef = useRef(0);
  const latestRequestRef = useRef(0);

  const handleAmbiguousFailure = useCallback(
    async (requestNumber: number) => {
      try {
        const list = await api.drafts.list(draft.thread_id);
        const updated = list.find((d) => d.id === draftId);

        if (requestNumber !== latestRequestRef.current) {
          return;
        }

        if (!updated) {
          setErrorType('ambiguous');
          setErrorMessage('Draft not found.');
          return;
        }

        if (updated.status === 'sent') {
          setSendState('sent');
          onSuccess();
        } else if (updated.status === 'sending') {
          setAmbiguousState({
            draftStatus: 'sending',
            originalError: errorMessage,
          });
          setSendState('error');
        } else if (updated.status === 'draft') {
          setAmbiguousState({
            draftStatus: 'draft',
            originalError: errorMessage,
          });
          setSendState('error');
        } else {
          setErrorType('ambiguous');
          setErrorMessage(`Draft status is ${updated.status}.`);
          setSendState('error');
        }
      } catch {
        setErrorType('ambiguous');
        setErrorMessage('Could not check draft status.');
        setSendState('error');
      }
    },
    [draftId, draft.thread_id, onSuccess, errorMessage]
  );

  const handleSend = useCallback(async () => {
    setSendState('sending');
    setErrorType(null);
    setErrorMessage('');
    setAmbiguousState(null);

    const currentRequest = ++requestCounterRef.current;
    latestRequestRef.current = currentRequest;

    try {
      await onFlushPendingSave();

      if (currentRequest !== latestRequestRef.current) {
        return;
      }

      await api.drafts.send(draftId);

      if (currentRequest === latestRequestRef.current) {
        setSendState('sent');
        onSuccess();
      }
    } catch (err) {
      if (currentRequest !== latestRequestRef.current) {
        return;
      }

      if (!(err instanceof APIError)) {
        setErrorType('ambiguous');
        setErrorMessage('Network error. Checking draft status...');
        await handleAmbiguousFailure(currentRequest);
        return;
      }

      switch (err.status) {
        case 409:
          setErrorType('already_sent');
          setErrorMessage('Already sent or sending.');
          setSendState('error');
          break;
        case 429:
          setErrorType('send_cap');
          setErrorMessage('Daily send cap reached. Try again tomorrow.');
          setSendState('error');
          break;
        case 422:
          setErrorType('placeholders');
          setErrorMessage(err.message || 'Draft contains placeholders.');
          setSendState('error');
          break;
        case 401:
          if (err.message.includes('reconnect')) {
            setErrorType('reconnect_needed');
            setErrorMessage('Please reconnect your Gmail account.');
          } else {
            setErrorType('ambiguous');
            setErrorMessage('Authentication error. Checking draft status...');
            await handleAmbiguousFailure(currentRequest);
          }
          setSendState('error');
          break;
        default:
          setErrorType('ambiguous');
          setErrorMessage('Send failed. Checking draft status...');
          await handleAmbiguousFailure(currentRequest);
      }
    }
  }, [draftId, onFlushPendingSave, onSuccess, handleAmbiguousFailure]);

  const openConfirmation = useCallback(() => {
    setSendState('confirming');
  }, []);

  const closeModal = useCallback(() => {
    if (sendState !== 'sending') {
      setSendState('idle');
      setErrorType(null);
      setErrorMessage('');
      setAmbiguousState(null);
    }
  }, [sendState]);

  const handleMarkSent = useCallback(async () => {
    setSendState('sending');
    setErrorType(null);
    setErrorMessage('');

    const currentRequest = ++requestCounterRef.current;
    latestRequestRef.current = currentRequest;

    try {
      await api.drafts.markSent(draftId);

      if (currentRequest === latestRequestRef.current) {
        setSendState('sent');
        onSuccess();
      }
    } catch {
      if (currentRequest === latestRequestRef.current) {
        setErrorType('ambiguous');
        setErrorMessage('Failed to mark as sent.');
        setSendState('error');
      }
    }
  }, [draftId, onSuccess]);

  const handleRetry = useCallback(async () => {
    setSendState('sending');
    setErrorType(null);
    setErrorMessage('');
    setAmbiguousState(null);

    const currentRequest = ++requestCounterRef.current;
    latestRequestRef.current = currentRequest;

    try {
      await api.drafts.retry(draftId);

      if (currentRequest === latestRequestRef.current) {
        setSendState('sent');
        onSuccess();
      }
    } catch (err) {
      if (currentRequest === latestRequestRef.current) {
        setErrorType('ambiguous');
        setErrorMessage(
          err instanceof APIError ? err.message : 'Retry failed.'
        );
        setSendState('error');
      }
    }
  }, [draftId, onSuccess]);

  return {
    sendState,
    errorType,
    errorMessage,
    ambiguousState,
    openConfirmation,
    closeModal,
    handleSend,
    handleMarkSent,
    handleRetry,
  };
}
