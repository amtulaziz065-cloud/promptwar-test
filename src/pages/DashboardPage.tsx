import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  Camera,
  IndianRupee,
  Package,
  Sparkles,
  Stethoscope,
  Store,
  Tag,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PageHeader } from '@/components/layout';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  SkeletonCard,
  StatCard,
} from '@/components/ui';
import { HealthScoreGauge } from '@/features/dashboard/HealthScoreGauge';
import { useBusiness } from '@/hooks/useBusiness';
import { summarizeCampaignMetrics } from '@/lib/analyticsMath';
import { getErrorMessage } from '@/lib/errors';
import { formatDate, formatINR } from '@/lib/formatters';
import { calculateMarketingHealthScore } from '@/lib/healthScore';
import { fetchCampaignMetrics } from '@/services/analyticsService';
import { fetchMarketingPlans } from '@/services/autopilotService';
import { fetchCampaigns } from '@/services/campaignService';
import { fetchSavedContent } from '@/services/contentService';
import { fetchSavedOffers } from '@/services/offerService';
import { fetchProducts } from '@/services/productService';
import { chartTokens } from '@/styles/tokens';
import type { CampaignMetric, MarketingPlan } from '@/types/database';

const QUICK_WORKFLOW = [
  { label: 'Photo-to-Marketing AI', to: '/app/photo-ai', icon: Camera, desc: 'Generate multilingual posts' },
  { label: '7-Day Autopilot', to: '/app/autopilot', icon: CalendarDays, desc: 'Plan & track weekly calendar' },
  { label: 'Customer Finder', to: '/app/customers', icon: Users, desc: 'Explore buyer hypotheses' },
  { label: 'Smart Offers', to: '/app/offers', icon: Tag, desc: 'Margin-safe promo math' },
  { label: 'Analytics', to: '/app/analytics', icon: BarChart3, desc: 'Log real campaign results' },
  { label: 'Marketing Doctor', to: '/app/doctor', icon: Stethoscope, desc: '3 prioritised AI fixes' },
];

export function DashboardPage() {
  const { business, loading: businessLoading } = useBusiness();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [productsCount, setProductsCount] = useState(0);
  const [savedContentCount, setSavedContentCount] = useState(0);
  const [savedOffersCount, setSavedOffersCount] = useState(0);
  const [campaignsCount, setCampaignsCount] = useState(0);
  const [plans, setPlans] = useState<MarketingPlan[]>([]);
  const [metrics, setMetrics] = useState<CampaignMetric[]>([]);

  const loadDashboard = useCallback(async () => {
    if (!business) return;
    setLoading(true);
    setError(null);
    try {
      const [prods, contents, planList, offers, metricRows, campaignList] = await Promise.all([
        fetchProducts(business.id),
        fetchSavedContent(business.id),
        fetchMarketingPlans(business.id),
        fetchSavedOffers(business.id),
        fetchCampaignMetrics(business.id),
        fetchCampaigns(business.id),
      ]);
      setProductsCount(prods.length);
      setSavedContentCount(contents.length);
      setPlans(planList);
      setSavedOffersCount(offers.length);
      setMetrics(metricRows);
      setCampaignsCount(campaignList.length);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load dashboard metrics.'));
    } finally {
      setLoading(false);
    }
  }, [business]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const analytics = useMemo(() => summarizeCampaignMetrics(metrics), [metrics]);
  const health = useMemo(
    () =>
      calculateMarketingHealthScore({
        business,
        productsCount,
        savedContentCount,
        plans,
        campaignsCount,
        savedOffersCount,
        analytics,
      }),
    [business, productsCount, savedContentCount, plans, campaignsCount, savedOffersCount, analytics]
  );

  const revenueChartData = useMemo(
    () =>
      [...metrics]
        .sort((a, b) => a.recorded_date.localeCompare(b.recorded_date))
        .slice(-7)
        .map((m) => ({
          date: formatDate(m.recorded_date),
          Revenue: m.revenue,
          Spend: m.spend,
        })),
    [metrics]
  );

  const revenueSparkline = useMemo(
    () => (revenueChartData.length >= 2 ? revenueChartData.map((d) => d.Revenue) : undefined),
    [revenueChartData]
  );

  if (businessLoading || loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
        </div>
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SkeletonCard lines={6} />
          </div>
          <div className="lg:col-span-7">
            <SkeletonCard lines={6} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={business ? `Welcome back — ${business.name}` : 'Dashboard'}
        description={
          business
            ? `${business.category} · ${business.location} · Monthly budget ${formatINR(business.monthly_marketing_budget)}`
            : 'Complete your Business Profile to unlock personalized AI workflows and live tracking.'
        }
        badge={
          <Badge variant={business ? 'success' : 'warning'}>
            {business ? 'Live Workspace' : 'Setup Needed'}
          </Badge>
        }
        actions={
          <Link to="/app/photo-ai">
            <Button pill leftIcon={<Sparkles className="h-4 w-4" />}>
              Photo-to-Marketing AI
            </Button>
          </Link>
        }
      />

      {error && (
        <Alert variant="danger" title="Dashboard sync issue">
          {error}
        </Alert>
      )}

      {!business && (
        <Alert variant="warning" title="Step 1: Register your Business Profile">
          <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
            <span>
              Add your business category, location, and monthly budget so Gemini tailors every campaign.
            </span>
            <Link to="/app/business">
              <Button size="sm" pill rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                Set up Business Profile
              </Button>
            </Link>
          </div>
        </Alert>
      )}

      {/* Top KPI Cards — 100% Real Stored Data */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Marketing Health Score"
          value={`${health.totalScore} / 100`}
          icon={<Sparkles className="h-4 w-4" />}
          iconTone="brand"
          subtitle={`Status: ${health.grade}`}
        />
        <StatCard
          label="Catalog Products"
          value={productsCount}
          icon={<Package className="h-4 w-4" />}
          iconTone="info"
          subtitle="With private photo storage"
        />
        <StatCard
          label="Saved AI Assets"
          value={savedContentCount + plans.length + campaignsCount}
          icon={<Camera className="h-4 w-4" />}
          iconTone="ai"
          subtitle={`${savedContentCount} kits · ${plans.length} plans · ${campaignsCount} campaigns`}
        />
        <StatCard
          label="Tracked Revenue"
          value={analytics.totalCampaigns > 0 ? formatINR(analytics.totalRevenue) : '—'}
          icon={<IndianRupee className="h-4 w-4" />}
          iconTone="emerald"
          sparkline={revenueSparkline}
          subtitle={
            analytics.totalCampaigns === 0
              ? 'No campaign metrics logged yet'
              : analytics.roas !== null
              ? `${analytics.roas}x ROAS across ${analytics.totalCampaigns} logs`
              : `${analytics.totalCampaigns} campaign logs`
          }
        />
      </div>

      {/* Health Score Gauge + Revenue Trend */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <HealthScoreGauge report={health} />
        </div>

        <div className="flex flex-col gap-5 lg:col-span-7">
          {revenueChartData.length > 0 ? (
            <Card padding="lg">
              <CardHeader>
                <div>
                  <CardTitle>Recent Campaign Revenue vs Spend</CardTitle>
                  <CardDescription>
                    Calculated strictly from your Analytics entries (last {revenueChartData.length} logs).
                  </CardDescription>
                </div>
                <Link to="/app/analytics">
                  <Button variant="secondary" size="sm" pill>
                    Full Analytics
                  </Button>
                </Link>
              </CardHeader>
              <CardContent className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenueChartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="dashRev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={chartTokens.brandTeal} stopOpacity={0.35} />
                        <stop offset="95%" stopColor={chartTokens.brandTeal} stopOpacity={0} />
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
                      tickFormatter={(v: number) => `₹${v}`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--mm-bg-card)',
                        borderColor: 'var(--mm-border-default)',
                        borderRadius: '12px',
                        fontSize: '12px',
                        color: 'var(--mm-text-primary)',
                      }}
                      formatter={(val: number, name: string) => [formatINR(val), name]}
                    />
                    <Area
                      type="monotone"
                      dataKey="Revenue"
                      stroke={chartTokens.brandTeal}
                      strokeWidth={2}
                      fill="url(#dashRev)"
                    />
                    <Area
                      type="monotone"
                      dataKey="Spend"
                      stroke={chartTokens.warningAmber}
                      strokeWidth={2}
                      fill="transparent"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          ) : (
            <EmptyState
              icon={<Store className="h-5 w-5" />}
              title="Log your first campaign to see Revenue vs Spend"
              description="MarketMate AI never displays fake charts. Once you enter real campaign figures in Analytics, your interactive Recharts trend appears here automatically."
              action={
                <Link to="/app/analytics">
                  <Button variant="secondary" pill>
                    Log Campaign Metrics
                  </Button>
                </Link>
              }
            />
          )}

          {/* Quick Actions Grid */}
          <Card padding="lg">
            <CardHeader className="mb-3">
              <CardTitle>Marketing Toolkit</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2.5 sm:grid-cols-2">
              {QUICK_WORKFLOW.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="flex items-center gap-3 rounded-md border border-line-subtle bg-surface-elevated/60 p-3 transition-colors hover:border-line-brand hover:bg-surface-elevated"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line-brand bg-brand-500/12 text-brand-600 dark:text-brand-400">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink-primary">{item.label}</p>
                      <p className="truncate text-[11px] text-ink-muted">{item.desc}</p>
                    </div>
                  </Link>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
