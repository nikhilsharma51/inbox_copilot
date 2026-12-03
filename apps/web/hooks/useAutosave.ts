import { useCallback, useEffect, useRef, useState } from 'react';

export type SaveState = 'idle' | 'saving' | 'failed';

interface UseAutosaveOptions {
  onSave: (data: { subject: string; body: string }) => Promise<{ warnings: string[] }>;
  debounceMs?: number;
}

export function useAutosave(options: UseAutosaveOptions) {
  const { onSave, debounceMs = 800 } = options;
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [warnings, setWarnings] = useState<string[]>([]);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const requestCounterRef = useRef(0);
  const latestRequestRef = useRef(0);

  const hasPlaceholder = (text: string) => /\[\[.*?\]\]/.test(text);

  const debouncedSave = useCallback(
    (subject: string, body: string) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(() => {
        setSaveState('saving');
        const currentRequest = ++requestCounterRef.current;
        latestRequestRef.current = currentRequest;

        onSave({ subject, body })
          .then((result) => {
            if (currentRequest === latestRequestRef.current) {
              setWarnings(result.warnings || []);
              setSaveState('idle');
            }
          })
          .catch(() => {
            if (currentRequest === latestRequestRef.current) {
              setSaveState('failed');
            }
          });
      }, debounceMs);
    },
    [onSave, debounceMs]
  );

  const flushSave = useCallback(async () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return {
    saveState,
    warnings,
    hasPlaceholder,
    debouncedSave,
    flushSave,
  };
}
