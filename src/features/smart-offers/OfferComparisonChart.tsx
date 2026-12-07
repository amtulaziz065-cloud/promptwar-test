import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui';
import { formatINR } from '@/lib/formatters';
import type { SimulatedOffer } from '@/lib/offerMath';
import { chartTokens } from '@/styles/tokens';

const SHORT_NAMES: Record<SimulatedOffer['offer_type'], string> = {
  discount: 'Discount',
  bogo: 'BOGO',
  bundle: 'Bundle',
  free_delivery: 'Free Delivery',
  limited_time: 'Flash Deal',
};

export function OfferComparisonChart({ scenarios }: { scenarios: SimulatedOffer[] }) {
  const data = scenarios.map((s) => ({
    name: SHORT_NAMES[s.offer_type],
    Revenue: s.projected_revenue,
    Profit: s.projected_profit,
    isLoss: s.is_loss,
  }));

  return (
    <Card padding="lg">
      <CardHeader>
        <div>
          <CardTitle>Revenue vs Net Profit Comparison</CardTitle>
          <CardDescription>
            Deterministic code calculation across all 5 promotional strategies (₹).
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 4 }}>
            <CartesianGrid stroke={chartTokens.gridStroke} strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="name"
              tick={{ fill: 'var(--mm-text-secondary)', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: 'var(--mm-text-muted)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(val: number) => `₹${Math.round(val / 1000)}k`}
            />
            <Tooltip
              cursor={{ fill: 'rgba(255,255,255,0.03)' }}
              contentStyle={{
                backgroundColor: 'var(--mm-bg-card)',
                borderColor: 'var(--mm-border-default)',
                borderRadius: '12px',
                fontSize: '12px',
                color: 'var(--mm-text-primary)',
              }}
              formatter={(value: number, name: string) => [formatINR(value), name]}
            />
            <Legend wrapperStyle={{ fontSize: '12px' }} />
            <Bar dataKey="Revenue" fill={chartTokens.infoSky} radius={[6, 6, 0, 0]} maxBarSize={38} />
            <Bar dataKey="Profit" radius={[6, 6, 0, 0]} maxBarSize={38}>
              {data.map((entry, idx) => (
                <Cell
                  key={`profit-${idx}`}
                  fill={entry.isLoss ? chartTokens.dangerRed : chartTokens.brandEmerald}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
