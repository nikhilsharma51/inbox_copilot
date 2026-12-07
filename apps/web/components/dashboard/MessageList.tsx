
'use client';

import React, { useState, useMemo } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Message } from '@/lib/types';
import { relativeTime, initials } from '@/lib/format';

interface MessageListProps {
  messages: Message[];
}

function isSafeUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return ['http:', 'https:', 'mailto:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}

function linkifyText(
  text: string,
  isFromMe: boolean
): React.ReactNode[] {
  const urlRegex = /(https?:\/\/[^\s]+|mailto:[^\s]+)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;

  let match;
  while ((match = urlRegex.exec(text)) !== null) {
    const url = match[0];

    if (lastIndex < match.index) {
      parts.push(text.slice(lastIndex, match.index));
    }

    if (isSafeUrl(url)) {
      const isMailto = url.startsWith('mailto:');
      const displayText =
        url.length > 50 ? `${url.slice(0, 47)}...` : url;

      parts.push(
        <a
          key={`link-${match.index}`}
          href={url}
          rel={isMailto ? undefined : 'noopener noreferrer'}
          target={isMailto ? undefined : '_blank'}
          title={url}
          className={`break-all underline underline-offset-2 transition-opacity hover:opacity-75 ${
            isFromMe ? 'text-surface' : 'text-[#354F42]'
          }`}
        >
          {displayText}
        </a>
      );
    } else {
      parts.push(url);
    }

    lastIndex = urlRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.length > 0 ? parts : [text];
}

export function MessageList({ messages }: MessageListProps) {
  const [expanded, setExpanded] = useState(false);

  const sortedMessages = useMemo(() => {
    return [...messages].sort(
      (a, b) =>
        new Date(a.date).getTime() - new Date(b.date).getTime()
    );
  }, [messages]);

  if (sortedMessages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <p className="text-sm text-[#263B32]-soft">
          No messages in this thread
        </p>
      </div>
    );
  }

  const hiddenCount = Math.max(0, sortedMessages.length - 2);
  const visibleMessages = expanded
    ? sortedMessages
    : sortedMessages.slice(-2);

  return (
    <div className="space-y-4">
      {hiddenCount > 0 && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="inline-flex items-center gap-2 rounded-control px-4 py-2 text-sm font-medium text-[#354F42] transition-colors duration-150 hover:bg-white-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
          >
            {expanded ? (
              <>
                <ChevronUp size={16} aria-hidden="true" />
                Show recent messages
              </>
            ) : (
              <>
                <ChevronDown size={16} aria-hidden="true" />
                Show earlier ({hiddenCount})
              </>
            )}
          </button>
        </div>
      )}

      <div className="space-y-5">
        {visibleMessages.map((message, index) => {
          const time = relativeTime(message.date);
          const name =
            message.from.split('<')[0].trim() || 'Unknown';
          const initText = initials(name);

          return (
            <div
              key={`${message.id}-${index}`}
              className={`flex min-w-0 items-end gap-3 ${
                message.is_from_me ? 'justify-end' : 'justify-start'
              }`}
            >
              {!message.is_from_me && (
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sage text-xs font-semibold text-[#354F42]">
                  {initText}
                </div>
              )}

              <div
                className={`w-full min-w-0 max-w-[85%] rounded-control p-4 shadow-sm sm:max-w-[70%] ${
                  message.is_from_me
                    ? 'bg-forest text-surface'
                    : 'border border-line bg-white text-[#263B32]'
                }`}
              >
                {!message.is_from_me && (
                  <p className="mb-1.5 truncate text-xs font-semibold text-[#263B32]-soft">
                    {name}
                  </p>
                )}

                <div className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                  {linkifyText(message.body, message.is_from_me)}
                </div>

                <p
                  className={`mt-2 text-right text-[11px] ${
                    message.is_from_me
                      ? 'text-surface/65'
                      : 'text-[#858B80]'
                  }`}
                >
                  {time}
                </p>
              </div>

              {message.is_from_me && (
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-semibold text-surface">
                  {initText}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
