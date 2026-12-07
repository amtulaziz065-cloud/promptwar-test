import { Info } from 'lucide-react';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui';
import type { MarketingHealthReport } from '@/lib/healthScore';
import { cn } from '@/lib/cn';

const GRADE_VARIANT = {
  'Needs Setup': 'warning',
  'Early Stage': 'info',
  Growing: 'brand',
  Strong: 'success',
} as const;

export function HealthScoreGauge({ report }: { report: MarketingHealthReport }) {
  const radius = 84;
  const circumference = Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, report.totalScore));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <Card glow padding="lg" className="h-full">
      <CardHeader>
        <div>
          <CardTitle>Marketing Health Score</CardTitle>
          <CardDescription>
            Real-time 0–100 score across 4 weighted pillars (25 pts each).
          </CardDescription>
        </div>
        <Badge variant={GRADE_VARIANT[report.grade]}>{report.grade}</Badge>
      </CardHeader>

      <CardContent>
        {/* Semi-circular arc gauge inspired by Subly reference */}
        <div className="flex flex-col items-center py-2">
          <svg
            viewBox="0 0 210 120"
            className="h-36 w-60 overflow-visible"
            role="img"
            aria-label={`Marketing Health Score ${report.totalScore} out of 100`}
          >
            <defs>
              <linearGradient id="mmHealthArc" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#F59E0B" />
                <stop offset="45%" stopColor="#14B8A6" />
                <stop offset="100%" stopColor="#10B981" />
              </linearGradient>
            </defs>

            {/* Track arc */}
            <path
              d="M 21 105 A 84 84 0 0 1 189 105"
              fill="none"
              stroke="var(--mm-border-default)"
              strokeWidth="14"
              strokeLinecap="round"
            />

            {/* Progress arc */}
            <path
              d="M 21 105 A 84 84 0 0 1 189 105"
              fill="none"
              stroke="url(#mmHealthArc)"
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-700 ease-out"
            />

            <text
              x="105"
              y="88"
              textAnchor="middle"
              className="fill-ink-primary text-3xl font-bold tabular-nums"
              style={{ fill: 'var(--mm-text-primary)', fontSize: '32px', fontWeight: 700 }}
            >
              {report.totalScore}
            </text>
            <text
              x="105"
              y="108"
              textAnchor="middle"
              style={{ fill: 'var(--mm-text-muted)', fontSize: '11px', fontWeight: 500 }}
            >
              out of 100
            </text>
          </svg>
        </div>

        {/* Transparent Breakdown */}
        <div className="mt-3 space-y-3 border-t border-line-subtle pt-4">
          {report.pillars.map((pillar) => {
            const pct = Math.round((pillar.score / pillar.maxScore) * 100);
            return (
              <div key={pillar.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-ink-primary flex items-center gap-1.5">
                    {pillar.label}
                    <span title={pillar.formula} className="text-ink-muted cursor-help">
                      <Info className="h-3 w-3" />
                    </span>
                  </span>
                  <span className="tabular-nums font-semibold text-brand-400">
                    {pillar.score} / {pillar.maxScore}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-elevated">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all duration-500',
                      pct >= 70
                        ? 'bg-status-success'
                        : pct >= 35
                        ? 'bg-brand-500'
                        : 'bg-status-warning'
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-[11px] text-ink-muted">
                  {pillar.statusNote} · <span className="opacity-80">{pillar.formula}</span>
                </p>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
