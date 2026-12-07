import { cn } from '@/lib/cn';

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
}

export function BrandLogo({ compact = false, className }: BrandLogoProps) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-brand-600 shadow-glow">
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5 text-ink-on-brand"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 17V7L9.5 13L15 7V17"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M19 6L20 8.5L22.5 9.5L20 10.5L19 13L18 10.5L15.5 9.5L18 8.5L19 6Z"
            fill="currentColor"
          />
        </svg>
      </div>
      {!compact && (
        <div className="min-w-0 leading-tight">
          <span className="block text-sm font-bold tracking-tight text-ink-primary">
            MarketMate <span className="text-brand-400">AI</span>
          </span>
          <span className="block text-[10px] font-medium uppercase tracking-wider text-ink-muted">
            Growth Studio
          </span>
        </div>
      )}
    </div>
  );
}
