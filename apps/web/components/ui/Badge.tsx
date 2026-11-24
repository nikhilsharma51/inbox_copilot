'use client';

import React from 'react';

type BadgeTone =
  | 'forest'
  | 'terracotta'
  | 'sage'
  | 'ink'
  | 'cream'
  | 'default';

interface BadgeProps {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}

const toneStyles: Record<BadgeTone, string> = {
  forest: 'bg-sage text-forest border border-sage',
  terracotta: 'bg-cream text-terracotta border border-cream',
  sage: 'bg-sage text-forest border border-sage',
  ink: 'bg-surface-muted text-ink border border-line',
  cream: 'bg-cream text-terracotta border border-cream',
  default: 'bg-surface text-ink border border-line',
};

export function Badge({
  children,
  tone = 'default',
  className = '',
}: BadgeProps) {
  const baseStyles =
    'inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-control';

  const combinedClassName = [
    baseStyles,
    toneStyles[tone],
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return <span className={combinedClassName}>{children}</span>;
}
