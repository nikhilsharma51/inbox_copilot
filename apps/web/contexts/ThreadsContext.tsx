'use client';

import { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import { Thread, Message } from '@/lib/types';
import { api } from '@/lib/api';

interface ThreadDetail extends Thread {
  messages: Message[];
}

interface ThreadsContextType {
  threads: Thread[];
  setThreads: (threads: Thread[]) => void;
  getThread: (id: string) => Thread | undefined;
  getThreadDetail: (id: string) => Promise<ThreadDetail>;
}

const ThreadsContext = createContext<ThreadsContextType | undefined>(undefined);

export function ThreadsProvider({ children }: { children: ReactNode }) {
  const [threads, setThreads] = useState<Thread[]>([]);

  const getThread = useCallback((id: string) => {
    return threads.find((t) => t.id === id);
  }, [threads]);

  const getThreadDetail = useCallback(async (id: string): Promise<ThreadDetail> => {
    return api.threads.get(id);
  }, []);

  return (
    <ThreadsContext.Provider value={{ threads, setThreads, getThread, getThreadDetail }}>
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
