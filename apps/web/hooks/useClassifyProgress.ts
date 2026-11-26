import { useEffect, useState, useRef, useCallback } from 'react';
import { api, APIError, friendlyMessage } from '@/lib/api';

export interface ClassifyProgressState {
  isRunning: boolean;
  classified: number;
  total: number;
  failedCount: number;
  error: string | null;
  isPolling: boolean;
}

export function useClassifyProgress(onComplete?: () => void) {
  const [state, setState] = useState<ClassifyProgressState>({
    isRunning: false,
    classified: 0,
    total: 0,
    failedCount: 0,
    error: null,
    isPolling: false,
  });

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const consecutiveErrorsRef = useRef(0);
  const hasInitializedRef = useRef(false);

  const clearInterval = useCallback(() => {
    if (intervalRef.current) {
      globalThis.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const poll = useCallback(async () => {
    try {
      const status = await api.status();
      consecutiveErrorsRef.current = 0;

      setState((prev) => ({
        ...prev,
        classified: status.classified || 0,
        total: status.total || 0,
        failedCount: status.failed || 0,
        error: null,
        isPolling: true,
      }));

      if (!status.running) {
        clearInterval();
        setState((prev) => ({
          ...prev,
          isRunning: false,
          isPolling: false,
        }));
        onComplete?.();
      }
    } catch (err) {
      const isAlreadyRunning = err instanceof APIError && err.status === 409;
      if (!isAlreadyRunning) {
        consecutiveErrorsRef.current += 1;
      }

      if (consecutiveErrorsRef.current >= 3) {
        clearInterval();
        const message = err instanceof APIError ? friendlyMessage(err) : 'Polling failed';
        setState((prev) => ({
          ...prev,
          error: message,
          isPolling: false,
        }));
      }
    }
  }, [clearInterval, onComplete]);

  const startPolling = useCallback(() => {
    if (intervalRef.current) return;
    
    intervalRef.current = setInterval(() => {
      poll();
    }, 2000);
  }, [poll]);

  const startClassify = async (retryFailed?: boolean) => {
    setState({
      isRunning: true,
      classified: 0,
      total: 0,
      failedCount: 0,
      error: null,
      isPolling: true,
    });
    consecutiveErrorsRef.current = 0;

    try {
      await api.classify(retryFailed);
      startPolling();
    } catch (err) {
      const message = err instanceof APIError ? friendlyMessage(err) : 'Failed to start classification';
      setState({
        isRunning: false,
        classified: 0,
        total: 0,
        failedCount: 0,
        error: message,
        isPolling: false,
      });
    }
  };

  useEffect(() => {
    if (!hasInitializedRef.current) {
      hasInitializedRef.current = true;
      
      const initStatus = async () => {
        try {
          const status = await api.status();
          if (status.running) {
            setState({
              isRunning: true,
              classified: status.classified || 0,
              total: status.total || 0,
              failedCount: status.failed || 0,
              error: null,
              isPolling: true,
            });
            if (!intervalRef.current) {
              intervalRef.current = setInterval(() => {
                poll();
              }, 2000);
            }
          }
        } catch {
        }
      };

      initStatus();
    }

    return () => {
      clearInterval();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const retryFailed = () => {
    if (state.failedCount > 0) {
      startClassify(true);
    }
  };

  return {
    ...state,
    startClassify,
    retryFailed,
  };
}
