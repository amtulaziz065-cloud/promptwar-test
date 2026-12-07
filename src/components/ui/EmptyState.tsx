import React from 'react';
import { cn } from '@/lib/cn';
import { Card } from './Card';

export interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <Card
      className={cn(
        'flex flex-col items-center justify-center border-dashed py-12 text-center',
        className
      )}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-line-brand bg-brand-500/12 text-brand-400">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-ink-primary">{title}</h3>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-ink-secondary">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </Card>
  );
}
