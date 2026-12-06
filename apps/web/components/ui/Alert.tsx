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
  info: 'bg-white-muted border-line text-[#263B32]',
  error: 'bg-cream border-cream text-terracotta',
  warning: 'bg-cream border-cream text-terracotta',
  success: 'bg-sage border-sage text-[#354F42]',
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
        {title && <div className="font-semibold text-sm text-[#263B32]">{title}</div>}
        <div className={`${title ? 'text-sm mt-1' : 'text-sm'} text-[#263B32]-soft`}>
          {message}
        </div>
      </div>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="flex-shrink-0 p-1 hover:opacity-60 transition-opacity text-[#263B32] text-lg"
          aria-label="Dismiss"
        >
          ✕
        </button>
      )}
    </div>
  );
}
