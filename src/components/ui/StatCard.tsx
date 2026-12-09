import React from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Card } from './Card';

export interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  iconTone?: 'brand' | 'emerald' | 'info' | 'warning' | 'danger' | 'ai';
  trend?: {
    value: string;
    positive?: boolean;
  };
  subtitle?: string;
  sparkline?: number[];
  className?: string;
}

const TONE_MAP = {
  brand: 'bg-brand-500/15 text-brand-600 dark:text-brand-400 border-line-brand',
  emerald: 'bg-status-success-soft text-status-success border-status-success/25',
  info: 'bg-status-info-soft text-status-info border-status-info/25',
  warning: 'bg-status-warning-soft text-status-warning border-status-warning/25',
  danger: 'bg-status-danger-soft text-status-danger border-status-danger/25',
  ai: 'bg-status-ai-soft text-status-ai border-status-ai/25',
};

function buildSparklinePath(values: number[]): string {
  if (values.length < 2) return '';
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const width = 120;
  const height = 36;
  const step = width / (values.length - 1);

  return values
    .map((val, idx) => {
      const x = idx * step;
      const y = height - ((val - min) / range) * (height - 6) - 3;
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
}

export function StatCard({
  label,
  value,
  icon,
  iconTone = 'brand',
  trend,
  subtitle,
  sparkline,
  className,
}: StatCardProps) {
  const path = sparkline && sparkline.length >= 2 ? buildSparklinePath(sparkline) : '';

  return (
    <Card interactive className={cn('overflow-hidden', className)}>
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium text-ink-secondary">{label}</span>
        <span
          className={cn(
            'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border',
            TONE_MAP[iconTone]
          )}
        >
          {icon}
        </span>
      </div>

      <div className="mt-3 flex items-end justify-between gap-2">
        <div>
          <p className="tabular-nums text-2xl font-bold tracking-tight text-ink-primary">
            {value}
          </p>
          {(trend || subtitle) && (
            <div className="mt-1.5 flex items-center gap-1.5 text-xs">
              {trend && (
                <span
                  className={cn(
                    'inline-flex items-center gap-1 font-medium tabular-nums',
                    trend.positive !== false ? 'text-status-success' : 'text-status-danger'
                  )}
                >
                  {trend.positive !== false ? (
                    <TrendingUp className="h-3 w-3" />
                  ) : (
                    <TrendingDown className="h-3 w-3" />
                  )}
                  {trend.value}
                </span>
              )}
              {subtitle && <span className="text-ink-muted">{subtitle}</span>}
            </div>
          )}
        </div>

        {path && (
          <svg
            viewBox="0 0 120 36"
            className="h-9 w-24 shrink-0 overflow-visible opacity-80"
            aria-hidden="true"
          >
            <path
              d={path}
              fill="none"
              stroke="var(--mm-brand-400)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
    </Card>
  );
}
