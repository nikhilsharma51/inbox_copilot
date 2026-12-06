'use client';

import React, { useState, useMemo } from 'react';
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
    return ['http://', 'https://', 'mailto:'].some((prefix) => url.startsWith(prefix));
  }
}

function linkifyText(text: string): (string | React.ReactElement)[] {
  const urlRegex = /(https?:\/\/[^\s]+|mailto:[^\s]+)/g;
  const parts: (string | React.ReactElement)[] = [];
  let lastIndex = 0;

  let match;
  const regex = new RegExp(urlRegex);
  while ((match = regex.exec(text)) !== null) {
    const url = match[0];

    if (lastIndex < match.index) {
      parts.push(text.slice(lastIndex, match.index));
    }

    if (isSafeUrl(url)) {
      const isMailto = url.startsWith('mailto:');
      const href = isMailto ? url : url;
      const displayText = url.length > 50 ? url.slice(0, 47) + '...' : url;

      parts.push(
        <a
          key={`link-${match.index}`}
          href={href}
          rel="noopener noreferrer"
          target={isMailto ? undefined : '_blank'}
          className="text-[#354F42] underline hover:no-underline break-all"
        >
          {displayText}
        </a>
      );
    } else {
      parts.push(url);
    }

    lastIndex = regex.lastIndex;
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
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
  }, [messages]);

  if (sortedMessages.length === 0) {
    return (
      <div className="text-center py-12 text-[#263B32]-soft">
        <p className="text-sm">No messages in this thread</p>
      </div>
    );
  }

  const hiddenCount = Math.max(0, sortedMessages.length - 2);
  const visibleMessages = expanded ? sortedMessages : sortedMessages.slice(-2);

  return (
    <div className="space-y-4">
      {hiddenCount > 0 && !expanded && (
        <button
          onClick={() => setExpanded(true)}
          className="w-full text-center py-3 text-sm text-[#354F42] hover:bg-white-muted rounded-control transition-colors"
        >
          Show earlier ({hiddenCount})
        </button>
      )}

      {visibleMessages.map((message, index) => {
        const time = relativeTime(message.date);
        const name = message.from.split('<')[0].trim() || 'Unknown';
        const initText = initials(name);

        return (
          <div
            key={`${message.id}-${index}`}
            className={`flex gap-3 ${message.is_from_me ? 'justify-end' : 'justify-start'}`}
          >
            {!message.is_from_me && (
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-white-muted flex items-center justify-center text-xs font-semibold text-[#263B32]">
                {initText}
              </div>
            )}

            <div
              className={`flex-1 max-w-[70%] ${
                message.is_from_me ? 'bg-forest text-surface' : 'bg-white-muted text-[#263B32]'
              } rounded-control p-4`}
            >
              {!message.is_from_me && (
                <p className="text-xs font-medium mb-1 opacity-75">{name}</p>
              )}

              <div className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                {linkifyText(message.body).map((part, i) => {
                  if (typeof part === 'string') {
                    return <span key={i}>{part}</span>;
                  }
                  return part;
                })}
              </div>

              <p className="text-xs opacity-60 mt-2">{time}</p>
            </div>

            {message.is_from_me && (
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-forest flex items-center justify-center text-xs font-semibold text-surface">
                {initText}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
