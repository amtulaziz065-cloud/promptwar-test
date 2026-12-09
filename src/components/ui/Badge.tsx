import React from 'react';
import { cn } from '@/lib/cn';

export type BadgeVariant = 'default' | 'brand' | 'success' | 'warning' | 'danger' | 'info' | 'ai';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: 'bg-surface-elevated text-ink-secondary border-line',
  brand: 'bg-brand-500/12 text-brand-600 dark:text-brand-300 border-line-brand',
  success: 'bg-status-success-soft text-status-success border-status-success/25',
  warning: 'bg-status-warning-soft text-status-warning border-status-warning/25',
  danger: 'bg-status-danger-soft text-status-danger border-status-danger/25',
  info: 'bg-status-info-soft text-status-info border-status-info/25',
  ai: 'bg-status-ai-soft text-status-ai border-status-ai/25',
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ className, variant = 'default', children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-tight',
        VARIANT_CLASSES[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
