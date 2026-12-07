import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui';
import type { ComputedCampaignRow } from '@/lib/analyticsMath';
import { formatDate, formatINR } from '@/lib/formatters';
import { chartTokens } from '@/styles/tokens';

export function AnalyticsCharts({ rows }: { rows: ComputedCampaignRow[] }) {
  const chronological = [...rows]
    .sort((a, b) => a.recorded_date.localeCompare(b.recorded_date))
    .map((r) => ({
      date: formatDate(r.recorded_date),
      name: r.campaign_name,
      Revenue: r.revenue,
      Spend: r.spend,
    }));

  const comparison = rows.slice(0, 8).map((r) => ({
    name: r.campaign_name.length > 16 ? `${r.campaign_name.slice(0, 15)}…` : r.campaign_name,
    'Engagement %': r.engagementRatePct,
    'Enquiry Conv %': r.enquiryConversionPct,
    'Purchase Conv %': r.purchaseConversionPct,
  }));

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card padding="lg">
        <CardHeader>
          <div>
            <CardTitle>Revenue vs Ad Spend</CardTitle>
            <CardDescription>Chronological performance across logged campaigns (₹).</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chronological} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="mmRevGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={chartTokens.brandEmerald} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={chartTokens.brandEmerald} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="mmSpendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={chartTokens.infoSky} stopOpacity={0.28} />
                  <stop offset="95%" stopColor={chartTokens.infoSky} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={chartTokens.gridStroke} strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fill: 'var(--mm-text-secondary)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: 'var(--mm-text-muted)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(val: number) => `₹${val}`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--mm-bg-card)',
                  borderColor: 'var(--mm-border-default)',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: 'var(--mm-text-primary)',
                }}
                formatter={(val: number, label: string) => [formatINR(val), label]}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Area
                type="monotone"
                dataKey="Revenue"
                stroke={chartTokens.brandEmerald}
                strokeWidth={2}
                fill="url(#mmRevGrad)"
              />
              <Area
                type="monotone"
                dataKey="Spend"
                stroke={chartTokens.infoSky}
                strokeWidth={2}
                fill="url(#mmSpendGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card padding="lg">
        <CardHeader>
          <div>
            <CardTitle>Campaign Conversion Funnel (%)</CardTitle>
            <CardDescription>Side-by-side engagement, enquiry, and purchase conversion rates.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={comparison} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={chartTokens.gridStroke} strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: 'var(--mm-text-secondary)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: 'var(--mm-text-muted)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(val: number) => `${val}%`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--mm-bg-card)',
                  borderColor: 'var(--mm-border-default)',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: 'var(--mm-text-primary)',
                }}
                formatter={(val: number, label: string) => [`${val}%`, label]}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="Engagement %" fill={chartTokens.aiIndigo} radius={[5, 5, 0, 0]} maxBarSize={24} />
              <Bar dataKey="Enquiry Conv %" fill={chartTokens.infoSky} radius={[5, 5, 0, 0]} maxBarSize={24} />
              <Bar dataKey="Purchase Conv %" fill={chartTokens.brandTeal} radius={[5, 5, 0, 0]} maxBarSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
