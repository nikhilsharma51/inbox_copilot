'use client';

import React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon-sm';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  children?: React.ReactNode;
  asChild?: boolean;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-forest text-surface hover:bg-forest-hover active:bg-forest disabled:bg-forest disabled:opacity-50',
  secondary:
    'bg-surface text-ink border border-line hover:bg-surface-muted active:bg-surface-muted disabled:opacity-50',
  danger:
    'bg-terracotta text-surface hover:opacity-90 active:opacity-80 disabled:opacity-50',
  ghost:
    'bg-transparent text-ink hover:bg-surface-muted active:bg-surface disabled:opacity-50',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'px-3 py-2 text-sm',
  md: 'px-4 py-2.5 text-base',
  lg: 'px-6 py-3 text-base',
  'icon-sm': 'p-1.5 w-8 h-8',
};

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled,
  className = '',
  children,
  asChild, // eslint-disable-line @typescript-eslint/no-unused-vars
  ...props
}: ButtonProps) {
  const baseStyles =
    'font-medium rounded-control transition-colors duration-150 ease-out focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-forest disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 min-h-11';

  const combinedClassName = [
    baseStyles,
    variantStyles[variant],
    sizeStyles[size],
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      {...props}
      disabled={disabled || isLoading}
      className={combinedClassName}
    >
      {isLoading && (
        <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </button>
  );
}
