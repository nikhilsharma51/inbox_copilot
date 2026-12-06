'use client';

import React from 'react';
import { Button } from './Button';

interface EmptyStateProps {
  icon?: string;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export function EmptyState({
  icon = '📭',
  title,
  description,
  action,
  className = '',
}: EmptyStateProps) {
  const baseStyles = 'flex flex-col items-center justify-center py-20 px-6 text-center';

  return (
    <div className={`${baseStyles} ${className}`.trim()}>
      <div className="text-6xl mb-6">{icon}</div>
      <h3 className="text-2xl font-serif text-[#263B32] mb-3 leading-tight">{title}</h3>
      <p className="text-base text-[#263B32]-soft max-w-sm mb-8">{description}</p>
      {action && (
        <Button onClick={action.onClick} variant="primary">
          {action.label}
        </Button>
      )}
    </div>
  );
}
