import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useChat } from '@/hooks/useChat';
import { api } from '@/lib/api';

vi.mock('@/lib/api', () => ({
  api: {
    chat: {
      ask: vi.fn(),
    },
  },
  APIError: class APIError extends Error {
    constructor(public status: number, message: string) {
      super(message);
      this.name = 'APIError';
    }
  },
  friendlyMessage: vi.fn((err) => err.message),
}));

describe('useChat', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('validation', () => {
    it('rejects empty messages', () => {
      const { result } = renderHook(() => useChat());
      const error = result.current.validateMessage('');
      expect(error).toBe('Message cannot be empty');
    });

    it('rejects whitespace-only messages', () => {
      const { result } = renderHook(() => useChat());
      const error = result.current.validateMessage('   \n  \t  ');
      expect(error).toBe('Message cannot be empty');
    });

    it('rejects messages over 2000 characters', () => {
      const { result } = renderHook(() => useChat());
      const longMessage = 'a'.repeat(2001);
      const error = result.current.validateMessage(longMessage);
      expect(error).toBe('Message must be 2000 characters or less');
    });

    it('accepts valid messages', () => {
      const { result } = renderHook(() => useChat());
      const error = result.current.validateMessage('Hello, world!');
      expect(error).toBeNull();
    });

    it('accepts messages at exactly 2000 characters', () => {
      const { result } = renderHook(() => useChat());
      const message = 'a'.repeat(2000);
      const error = result.current.validateMessage(message);
      expect(error).toBeNull();
    });
  });

  describe('sendMessage', () => {
    it('trims whitespace before sending', async () => {
      const mockResponse = {
        answer: 'Response',
        tool_calls: [],
      };
      vi.mocked(api.chat.ask).mockResolvedValue(mockResponse);

      const { result } = renderHook(() => useChat());

      await act(async () => {
        await result.current.sendMessage('  Hello  \n');
      });

      expect(api.chat.ask).toHaveBeenCalledWith('Hello');
    });

    it('prevents double-send while request is pending', async () => {
      let resolveFirst: (() => void) | undefined;
      const firstPromise = new Promise<{
        answer: string;
        tool_calls: string[];
      }>((resolve) => {
        resolveFirst = () => resolve({
          answer: 'First',
          tool_calls: [],
        });
      });

      vi.mocked(api.chat.ask).mockReturnValueOnce(firstPromise);

      const { result } = renderHook(() => useChat());

      // Start first request
      act(() => {
        result.current.sendMessage('First message');
      });

      expect(result.current.isPending).toBe(true);

      // Try to send second message while first is pending
      const error = await act(async () => {
        return await result.current.sendMessage('Second message');
      });

      expect(error).toBe('Please wait for the current response');
      expect(api.chat.ask).toHaveBeenCalledTimes(1);

      // Resolve first request
      await act(async () => {
        resolveFirst!();
        await firstPromise;
      });

      expect(result.current.isPending).toBe(false);
    });

    it('adds user and assistant messages on success', async () => {
      const mockResponse = {
        answer: 'Here are your emails',
        tool_calls: ['search_emails'],
      };
      vi.mocked(api.chat.ask).mockResolvedValue(mockResponse);

      const { result } = renderHook(() => useChat());

      await act(async () => {
        await result.current.sendMessage('Show me my emails');
      });

      expect(result.current.messages).toHaveLength(2);
      expect(result.current.messages[0]).toMatchObject({
        role: 'user',
        content: 'Show me my emails',
      });
      expect(result.current.messages[1]).toMatchObject({
        role: 'assistant',
        content: 'Here are your emails',
        toolCalls: ['search_emails'],
      });
    });

    it('includes draft_id when present', async () => {
      const mockResponse = {
        answer: 'Draft created',
        tool_calls: ['create_draft'],
        draft_id: 'draft-123',
      };
      vi.mocked(api.chat.ask).mockResolvedValue(mockResponse);

      const { result } = renderHook(() => useChat());

      await act(async () => {
        await result.current.sendMessage('Draft a reply');
      });

      expect(result.current.messages[1]).toMatchObject({
        role: 'assistant',
        content: 'Draft created',
        toolCalls: ['create_draft'],
        draftId: 'draft-123',
      });
    });

    it('handles 401 reconnect error', async () => {
      const { APIError } = await import('@/lib/api');
      vi.mocked(api.chat.ask).mockRejectedValue(
        new APIError(401, 'mailbox needs reconnecting')
      );

      const { result } = renderHook(() => useChat());

      await act(async () => {
        await result.current.sendMessage('Test');
      });

      expect(result.current.showReconnectBanner).toBe(true);
      expect(result.current.messages[1]).toMatchObject({
        role: 'assistant',
        isError: true,
      });
    });

    it('handles network errors', async () => {
      vi.mocked(api.chat.ask).mockRejectedValue(new Error('Network error'));

      const { result } = renderHook(() => useChat());

      await act(async () => {
        await result.current.sendMessage('Test');
      });

      expect(result.current.messages[1]).toMatchObject({
        role: 'assistant',
        content: 'Network error. Please check your connection.',
        isError: true,
      });
    });

    it('handles timeout errors', async () => {
      vi.mocked(api.chat.ask).mockRejectedValue(new Error('Request timeout'));

      const { result } = renderHook(() => useChat());

      await act(async () => {
        await result.current.sendMessage('Test');
      });

      expect(result.current.messages[1]).toMatchObject({
        role: 'assistant',
        content: 'Request timed out. Please try again.',
        isError: true,
      });
    });

    it('handles generic errors', async () => {
      vi.mocked(api.chat.ask).mockRejectedValue(new Error('Unknown error'));

      const { result } = renderHook(() => useChat());

      await act(async () => {
        await result.current.sendMessage('Test');
      });

      expect(result.current.messages[1]).toMatchObject({
        role: 'assistant',
        content: 'Something went wrong. Please try again.',
        isError: true,
      });
    });
  });

  describe('clearMessages', () => {
    it('clears all messages and reconnect banner', async () => {
      const mockResponse = {
        answer: 'Response',
        tool_calls: [],
      };
      vi.mocked(api.chat.ask).mockResolvedValue(mockResponse);

      const { result } = renderHook(() => useChat());

      await act(async () => {
        await result.current.sendMessage('Test');
      });

      expect(result.current.messages).toHaveLength(2);

      act(() => {
        result.current.clearMessages();
      });

      expect(result.current.messages).toHaveLength(0);
      expect(result.current.showReconnectBanner).toBe(false);
    });
  });

  describe('message IDs', () => {
    it('generates unique IDs for each message', async () => {
      const mockResponse = {
        answer: 'Response',
        tool_calls: [],
      };
      vi.mocked(api.chat.ask).mockResolvedValue(mockResponse);

      const { result } = renderHook(() => useChat());

      await act(async () => {
        await result.current.sendMessage('First');
      });

      await act(async () => {
        await result.current.sendMessage('Second');
      });

      const ids = result.current.messages.map((m) => m.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });
  });
});
