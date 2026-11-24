'use client';

import React from 'react';

type AlertType = 'info' | 'error' | 'warning' | 'success';

interface AlertProps {
  type?: AlertType;
  title?: string;
  message: string;
  onDismiss?: () => void;
  className?: string;
}

const typeStyles: Record<AlertType, string> = {
  info: 'bg-surface-muted border-line text-ink',
  error: 'bg-cream border-cream text-terracotta',
  warning: 'bg-cream border-cream text-terracotta',
  success: 'bg-sage border-sage text-forest',
};

const typeIcons: Record<AlertType, string> = {
  info: 'ℹ️',
  error: '⚠️',
  warning: '⚠️',
  success: '✓',
};

export function Alert({
  type = 'info',
  title,
  message,
  onDismiss,
  className = '',
}: AlertProps) {
  const baseStyles =
    'flex items-start gap-4 border rounded-card p-4 relative animate-in fade-in slide-in-from-top-2';

  const combinedClassName = [baseStyles, typeStyles[type], className]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={combinedClassName} role="alert">
      <span className="text-lg flex-shrink-0 mt-0.5">{typeIcons[type]}</span>
      <div className="flex-1 min-w-0">
        {title && <div className="font-semibold text-sm text-ink">{title}</div>}
        <div className={`${title ? 'text-sm mt-1' : 'text-sm'} text-ink-soft`}>
          {message}
        </div>
      </div>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="flex-shrink-0 p-1 hover:opacity-60 transition-opacity text-ink text-lg"
          aria-label="Dismiss"
        >
          ✕
        </button>
      )}
    </div>
  );
}
