import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '@/lib/cn';

export type AlertVariant = 'info' | 'success' | 'warning' | 'danger';

const ALERT_STYLES: Record<AlertVariant, { wrapper: string; icon: React.ReactNode }> = {
  info: {
    wrapper: 'border-line-brand bg-brand-500/10 text-ink-primary',
    icon: <Info className="h-4 w-4 shrink-0 text-brand-400" />,
  },
  success: {
    wrapper: 'border-status-success/30 bg-status-success-soft text-ink-primary',
    icon: <CheckCircle2 className="h-4 w-4 shrink-0 text-status-success" />,
  },
  warning: {
    wrapper: 'border-status-warning/35 bg-status-warning-soft text-ink-primary',
    icon: <AlertTriangle className="h-4 w-4 shrink-0 text-status-warning" />,
  },
  danger: {
    wrapper: 'border-status-danger/35 bg-status-danger-soft text-ink-primary',
    icon: <AlertCircle className="h-4 w-4 shrink-0 text-status-danger" />,
  },
};

export interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export function Alert({ variant = 'info', title, children, className }: AlertProps) {
  const style = ALERT_STYLES[variant];
  return (
    <div
      role="alert"
      className={cn('flex items-start gap-3 rounded-md border px-4 py-3 text-xs', style.wrapper, className)}
    >
      <div className="mt-0.5">{style.icon}</div>
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold text-ink-primary">{title}</p>}
        <div className={cn('leading-relaxed text-ink-secondary', title && 'mt-0.5')}>{children}</div>
      </div>
    </div>
  );
}
