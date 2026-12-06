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

  const components: Components = {
    img: ({ alt }) => {
      return <span className="text-[#858B80] italic">{alt || '[image]'}</span>;
    },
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
          className="text-[#354F42] underline hover:text-[#354F42]-hover"
          {...props}
        >
          {children}
        </a>
      );
    },
  };

  const urlTransform = (url: string) => {
    return /^(https?:|mailto:)/i.test(url) ? url : '';
  };

  if (isUser) {
    return (
      <div className="flex justify-end mb-4">
        <div className="max-w-[80%] rounded-xl bg-forest text-paper px-5 py-3">
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start mb-4">
      <div className="max-w-[80%] rounded-xl bg-white border border-line px-5 py-3">
        {message.isError ? (
          <p className="text-sm text-red-700">{message.content}</p>
        ) : (
          <>
            <div className="prose prose-sm max-w-none">
              <ReactMarkdown
                components={components}
                urlTransform={urlTransform}
                disallowedElements={['html', 'script', 'style', 'iframe']}
              >
                {message.content}
              </ReactMarkdown>
            </div>

            {message.toolCalls && message.toolCalls.length > 0 && (
              <div className="mt-3 pt-3 border-t border-line">
                <p className="text-xs text-[#858B80]">
                  Used: {message.toolCalls.join(', ')}
                </p>
              </div>
            )}

            {message.draftId && (
              <div className="mt-3 p-3 bg-sage rounded-lg border border-forest/20">
                <p className="text-sm font-medium text-[#263B32] mb-1">
                  Draft created
                </p>
                <p className="text-xs text-[#858B80] mb-3">
                  Nothing has been sent.
                </p>
                <Link
                  href={`/dashboard/draft/${message.draftId}`}
                  className="inline-flex items-center text-sm font-medium text-[#354F42] hover:text-[#354F42]-hover"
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
