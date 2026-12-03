'use client';

import { createContext, useContext, useState, ReactNode, useCallback, useEffect } from 'react';
import { Thread, Message } from '@/lib/types';
import { api } from '@/lib/api';

interface ThreadDetail extends Thread {
  messages: Message[];
}

interface ThreadsContextType {
  threads: Thread[];
  setThreads: (threads: Thread[]) => void;
  getThread: (id: string) => Thread | undefined;
  updateThread: (id: string, updates: Partial<Thread>) => void;
  refetchThreads: () => Promise<void>;
  getThreadDetail: (id: string) => Promise<ThreadDetail>;
}

const ThreadsContext = createContext<ThreadsContextType | undefined>(undefined);

export function ThreadsProvider({ children }: { children: ReactNode }) {
  const [threads, setThreads] = useState<Thread[]>([]);

  const refetchThreads = useCallback(async () => {
    try {
      const data = await api.threads.list();
      setThreads(data);
    } catch (err) {
      console.error('Failed to refetch threads:', err);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refetchThreads();
  }, [refetchThreads]);

  const getThread = useCallback((id: string) => {
    return threads.find((t) => t.id === id);
  }, [threads]);

  const updateThread = useCallback((id: string, updates: Partial<Thread>) => {
    setThreads((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...updates } : t))
    );
  }, []);

  const getThreadDetail = useCallback(async (id: string): Promise<ThreadDetail> => {
    return api.threads.get(id);
  }, []);

  return (
    <ThreadsContext.Provider value={{ threads, setThreads, getThread, updateThread, refetchThreads, getThreadDetail }}>
      {children}
    </ThreadsContext.Provider>
  );
}

export function useThreads() {
  const context = useContext(ThreadsContext);
  if (!context) {
    throw new Error('useThreads must be used within ThreadsProvider');
  }
  return context;
}
