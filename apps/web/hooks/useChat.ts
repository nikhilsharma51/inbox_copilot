import { useCallback, useRef, useState } from 'react';
import { api, APIError, friendlyMessage } from '@/lib/api';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  toolCalls?: string[];
  draftId?: string;
  isError?: boolean;
}

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isPending, setIsPending] = useState(false);
  const [showReconnectBanner, setShowReconnectBanner] = useState(false);
  const messageIdCounter = useRef(0);

  const validateMessage = (text: string): string | null => {
    const trimmed = text.trim();
    if (!trimmed) {
      return 'Message cannot be empty';
    }
    if (trimmed.length > 2000) {
      return 'Message must be 2000 characters or less';
    }
    return null;
  };

  const sendMessage = useCallback(async (content: string) => {
    const error = validateMessage(content);
    if (error) {
      return error;
    }

    if (isPending) {
      return 'Please wait for the current response';
    }

    const userMessage: ChatMessage = {
      id: `msg-${++messageIdCounter.current}`,
      role: 'user',
      content: content.trim(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsPending(true);
    setShowReconnectBanner(false);

    try {
      const response = await api.chat.ask(content.trim());

      const assistantMessage: ChatMessage = {
        id: `msg-${++messageIdCounter.current}`,
        role: 'assistant',
        content: response.answer,
        toolCalls: response.tool_calls,
        draftId: response.draft_id || undefined,
      };

      setMessages((prev) => [...prev, assistantMessage]);
      return null;
    } catch (err) {
      let errorMessage = 'Something went wrong. Please try again.';
      let reconnectNeeded = false;

      if (err instanceof APIError) {
        if (err.status === 401 && err.message.includes('reconnect')) {
          reconnectNeeded = true;
        }
        errorMessage = friendlyMessage(err);
      } else if (err instanceof Error && err.message.includes('timeout')) {
        errorMessage = 'Request timed out. Please try again.';
      } else if (err instanceof Error && err.message.toLowerCase().includes('network')) {
        errorMessage = 'Network error. Please check your connection.';
      }

      if (reconnectNeeded) {
        setShowReconnectBanner(true);
      }

      const errorMsg: ChatMessage = {
        id: `msg-${++messageIdCounter.current}`,
        role: 'assistant',
        content: errorMessage,
        isError: true,
      };

      setMessages((prev) => [...prev, errorMsg]);
      return null;
    } finally {
      setIsPending(false);
    }
  }, [isPending]);

  const clearMessages = useCallback(() => {
    setMessages([]);
    setShowReconnectBanner(false);
  }, []);

  return {
    messages,
    isPending,
    showReconnectBanner,
    sendMessage,
    clearMessages,
    validateMessage,
  };
}
