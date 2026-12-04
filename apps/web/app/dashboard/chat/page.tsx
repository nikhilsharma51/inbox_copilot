'use client';

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import { useChat } from '@/hooks/useChat';
import { ChatAnswer } from '@/components/ChatAnswer';
import { Spinner } from '@/components/ui';
import { RotateCw } from 'lucide-react';

const EXAMPLE_QUESTIONS = [
  'Which emails need a reply?',
  'Summarize my unread emails',
  'What are the high-priority threads?',
];

export default function ChatPage() {
  const {
    messages,
    isPending,
    showReconnectBanner,
    sendMessage,
    validateMessage,
  } = useChat();

  const [input, setInput] = useState('');
  const [isComposing, setIsComposing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom when messages change (only if near bottom)
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container || messages.length === 0) return;

    const isNearBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight <
      100;

    if (isNearBottom) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  // Compute validation error directly from input
  const currentValidationError = validateMessage(input);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const error = validateMessage(input);
    if (error || isPending) {
      return;
    }

    const userInput = input;
    setInput(''); // Clear input immediately

    const sendError = await sendMessage(userInput);
    if (sendError) {
      // Restore input if send failed
      setInput(userInput);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Don't send on Enter if IME is composing
    if (e.key === 'Enter' && !e.shiftKey && !isComposing) {
      e.preventDefault();
      handleSubmit(e as unknown as FormEvent);
    }
  };

  const handleExampleClick = (question: string) => {
    setInput(question);
    textareaRef.current?.focus();
  };

  const charCount = input.length;
  const isOverLimit = charCount > 2000;

  return (
    <div className="flex flex-col h-screen bg-paper">
      {/* Reconnect banner */}
      {showReconnectBanner && (
        <div className="bg-terracotta/10 border-b border-terracotta/20 px-6 py-3">
          <div className="max-w-4xl mx-auto flex items-center gap-3">
            <RotateCw className="w-4 h-4 text-terracotta flex-shrink-0" />
            <p className="text-sm text-ink-soft">
              Your Gmail connection needs to be refreshed.{' '}
              <a
                href="/dashboard"
                className="text-forest underline hover:text-forest-hover"
              >
                Go to dashboard
              </a>
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="border-b border-line px-6 py-4 bg-surface">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-semibold text-ink">Ask your inbox</h1>
          <p className="text-sm text-muted mt-1">
            Ask questions about your emails. I can search and create drafts,
            but I won&apos;t send anything without your approval.
          </p>
        </div>
      </div>

      {/* Messages */}
      <div
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto px-6 py-6"
      >
        <div className="max-w-4xl mx-auto">
          {messages.length === 0 ? (
            /* Empty state with example questions */
            <div className="flex flex-col items-center justify-center h-full min-h-[400px]">
              <div className="text-center mb-8">
                <h2 className="text-xl font-medium text-ink mb-2">
                  What would you like to know?
                </h2>
                <p className="text-sm text-muted">
                  Try one of these questions to get started
                </p>
              </div>

              <div className="flex flex-col gap-3 w-full max-w-md">
                {EXAMPLE_QUESTIONS.map((question, index) => (
                  <button
                    key={index}
                    onClick={() => handleExampleClick(question)}
                    className="text-left px-5 py-4 rounded-xl bg-surface border border-line hover:border-forest/30 hover:bg-sage/30 transition-colors"
                  >
                    <p className="text-sm text-ink">{question}</p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Message list */
            <>
              {messages.map((message) => (
                <ChatAnswer key={message.id} message={message} />
              ))}

              {/* Thinking indicator */}
              {isPending && (
                <div className="flex justify-start mb-4">
                  <div className="rounded-xl bg-surface border border-line px-5 py-3">
                    <div className="flex items-center gap-2 text-muted">
                      <Spinner className="w-4 h-4" />
                      <span className="text-sm">Thinking...</span>
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </>
          )}
        </div>
      </div>

      {/* Input */}
      <div className="border-t border-line px-6 py-4 bg-surface">
        <div className="max-w-4xl mx-auto">
          <form onSubmit={handleSubmit}>
            <div className="relative">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                onCompositionStart={() => setIsComposing(true)}
                onCompositionEnd={() => setIsComposing(false)}
                placeholder="Ask a question about your inbox..."
                disabled={isPending}
                className="w-full px-4 py-3 pr-20 rounded-xl border border-line bg-paper text-ink placeholder:text-muted resize-none focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest disabled:opacity-50 disabled:cursor-not-allowed"
                rows={3}
                style={{ maxHeight: '200px' }}
              />

              {/* Character counter */}
              <div className="absolute bottom-3 right-3 flex items-center gap-3">
                <span
                  className={`text-xs ${
                    isOverLimit ? 'text-red-600' : 'text-muted'
                  }`}
                >
                  {charCount}/2000
                </span>
              </div>
            </div>

            {/* Validation error */}
            {currentValidationError && (
              <p className="text-xs text-red-600 mt-2">{currentValidationError}</p>
            )}

            {/* Send button and hints */}
            <div className="flex items-center justify-between mt-3">
              <p className="text-xs text-muted">
                Press <kbd className="px-1.5 py-0.5 rounded bg-surface-muted">Enter</kbd> to send,{' '}
                <kbd className="px-1.5 py-0.5 rounded bg-surface-muted">Shift + Enter</kbd> for new line
              </p>

              <button
                type="submit"
                disabled={isPending || !!currentValidationError || !input.trim()}
                className="px-5 py-2 rounded-lg bg-forest text-paper text-sm font-medium hover:bg-forest-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isPending ? 'Sending...' : 'Send'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
