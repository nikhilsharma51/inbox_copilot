'use client';

import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import type { Components } from 'react-markdown';
import type { ChatMessage } from '@/hooks/useChat';

interface ChatAnswerProps {
  message: ChatMessage;
}

export function ChatAnswer({ message }: ChatAnswerProps) {
  const isUser = message.role === 'user';

  // Safe markdown components - no images, no HTML passthrough
  const components: Components = {
    // Replace images with alt text
    img: ({ alt }) => {
      return <span className="text-muted italic">{alt || '[image]'}</span>;
    },
    // Safe links: http/https/mailto only, always noopener noreferrer
    a: ({ href, children, ...props }) => {
      const isAllowed = /^(https?:|mailto:)/i.test(href || '');
      if (!isAllowed) {
        return <span>{children}</span>;
      }
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-forest underline hover:text-forest-hover"
          {...props}
        >
          {children}
        </a>
      );
    },
  };

  // Safe URL transform
  const urlTransform = (url: string) => {
    return /^(https?:|mailto:)/i.test(url) ? url : '';
  };

  if (isUser) {
    // User messages: plain text, no markdown
    return (
      <div className="flex justify-end mb-4">
        <div className="max-w-[80%] rounded-xl bg-forest text-paper px-5 py-3">
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
      </div>
    );
  }

  // Assistant messages: markdown with safety restrictions
  return (
    <div className="flex justify-start mb-4">
      <div className="max-w-[80%] rounded-xl bg-surface border border-line px-5 py-3">
        {message.isError ? (
          <p className="text-sm text-red-700">{message.content}</p>
        ) : (
          <>
            <div className="prose prose-sm max-w-none">
              <ReactMarkdown
                components={components}
                urlTransform={urlTransform}
                // Disallow HTML - only markdown is parsed
                disallowedElements={['html', 'script', 'style', 'iframe']}
              >
                {message.content}
              </ReactMarkdown>
            </div>

            {/* Tool calls collapsed line */}
            {message.toolCalls && message.toolCalls.length > 0 && (
              <div className="mt-3 pt-3 border-t border-line">
                <p className="text-xs text-muted">
                  Used: {message.toolCalls.join(', ')}
                </p>
              </div>
            )}

            {/* Draft card */}
            {message.draftId && (
              <div className="mt-3 p-3 bg-sage rounded-lg border border-forest/20">
                <p className="text-sm font-medium text-ink mb-1">
                  Draft created
                </p>
                <p className="text-xs text-muted mb-3">
                  Nothing has been sent.
                </p>
                <Link
                  href={`/dashboard/draft/${message.draftId}`}
                  className="inline-flex items-center text-sm font-medium text-forest hover:text-forest-hover"
                >
                  Open draft →
                </Link>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
