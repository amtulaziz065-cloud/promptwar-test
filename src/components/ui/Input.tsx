import React from 'react';
import { cn } from '@/lib/cn';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
  pill?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, hint, error, leftIcon, rightSlot, pill = false, id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="mb-1.5 block text-xs font-medium text-ink-secondary">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <span className="pointer-events-none absolute left-3.5 text-ink-muted">
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={Boolean(error)}
            className={cn(
              'h-10 w-full border bg-surface-input text-sm text-ink-primary placeholder:text-ink-muted transition-colors',
              'border-line hover:border-line-strong focus:border-brand-500 focus:outline-none',
              pill ? 'rounded-full' : 'rounded-md',
              leftIcon ? 'pl-10' : 'px-3.5',
              rightSlot ? 'pr-10' : 'pr-3.5',
              error && 'border-status-danger focus:border-status-danger',
              className
            )}
            {...props}
          />
          {rightSlot && <div className="absolute right-2.5 flex items-center">{rightSlot}</div>}
        </div>
        {error ? (
          <p className="mt-1.5 text-xs text-status-danger">{error}</p>
        ) : hint ? (
          <p className="mt-1.5 text-xs text-ink-muted">{hint}</p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';
