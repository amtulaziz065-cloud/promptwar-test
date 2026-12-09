import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  IndianRupee,
  MessageSquare,
  Pencil,
  Plus,
  ShoppingBag,
  Stethoscope,
  Store,
  Trash2,
  TrendingUp,
} from 'lucide-react';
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
  Modal,
  Select,
  SkeletonCard,
  StatCard,
} from '@/components/ui';
import { AnalyticsCharts } from '@/features/analytics/AnalyticsCharts';
import { MetricEntryModal } from '@/features/analytics/MetricEntryModal';
import { useAuth } from '@/hooks/useAuth';
import { useBusiness } from '@/hooks/useBusiness';
import { useToast } from '@/hooks/useToast';
import { computeMetricRow, summarizeCampaignMetrics } from '@/lib/analyticsMath';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/lib/errors';
import { formatDate, formatINR, formatPercent } from '@/lib/formatters';
import { deleteCampaignMetric, fetchCampaignMetrics } from '@/services/analyticsService';
import type { CampaignMetric } from '@/types/database';

export function AnalyticsPage() {
  const { user } = useAuth();
  const { business, loading: businessLoading } = useBusiness();
  const { toast } = useToast();

  const [rows, setRows] = useState<CampaignMetric[]>([]);
  const [platformFilter, setPlatformFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<CampaignMetric | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CampaignMetric | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadMetrics = useCallback(async () => {
    if (!business) {
      setRows([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await fetchCampaignMetrics(business.id);
      setRows(list);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load campaign metrics.'));
    } finally {
      setLoading(false);
    }
  }, [business]);

  useEffect(() => {
    loadMetrics();
  }, [loadMetrics]);

  const filteredRows = useMemo(
    () =>
      platformFilter === 'all'
        ? rows
        : rows.filter((r) => r.platform.toLowerCase() === platformFilter.toLowerCase()),
    [rows, platformFilter]
  );

  const platformOptions = useMemo(() => {
    const platforms = Array.from(new Set(rows.map((r) => r.platform).filter(Boolean)));
    return [
      { value: 'all', label: 'All Platforms' },
      ...platforms.map((p) => ({ value: p, label: p })),
    ];
  }, [rows]);

  const computedRows = useMemo(() => filteredRows.map(computeMetricRow), [filteredRows]);
  const summary = useMemo(() => summarizeCampaignMetrics(filteredRows), [filteredRows]);
  const hasData = summary.totalCampaigns > 0;

  const handleConfirmDelete = async () => {
    if (!user || !deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCampaignMetric(user.id, deleteTarget.id);
      toast({ variant: 'success', title: 'Campaign entry deleted' });
      setDeleteTarget(null);
      await loadMetrics();
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Delete failed',
        description: getErrorMessage(err, 'Please try again.'),
      });
    } finally {
      setDeleting(false);
    }
  };

  if (businessLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (!business) {
    return (
      <div className="space-y-6">
        <PageHeader title="Analytics" description="Track real campaign performance and ROAS." />
        <EmptyState
          icon={<Store className="h-5 w-5" />}
          title="Set up your Business Profile first"
          description="Create your business profile to start logging campaign metrics and viewing Recharts performance."
          action={
            <Link to="/app/business">
              <Button pill>Create Business Profile</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Campaign Analytics"
        description="Real entered data only — calculate engagement rate, conversions, cost per enquiry, and ROAS."
        badge={<Badge variant="success">Live Data Only</Badge>}
        actions={
          <>
            {rows.length > 0 && (
              <Link to="/app/doctor">
                <Button variant="ai" pill leftIcon={<Stethoscope className="h-4 w-4" />}>
                  Diagnose with Marketing Doctor
                </Button>
              </Link>
            )}
            <Button
              pill
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditingRow(null);
                setModalOpen(true);
              }}
            >
              Log Campaign Metrics
            </Button>
          </>
        }
      />

      {error && (
        <Alert variant="danger" title="Error loading metrics">
          {error}
        </Alert>
      )}

      {/* Calculated Summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Engagement Rate"
          value={hasData ? formatPercent(summary.avgEngagementRatePct) : '—'}
          icon={<Activity className="h-4 w-4" />}
          iconTone="ai"
          subtitle={
            hasData
              ? `${summary.totalEngagements.toLocaleString('en-IN')} interactions`
              : 'Log metrics to calculate'
          }
        />
        <StatCard
          label="Enquiry Conversion"
          value={hasData ? formatPercent(summary.enquiryConversionPct) : '—'}
          icon={<MessageSquare className="h-4 w-4" />}
          iconTone="info"
          subtitle={hasData ? `${summary.totalEnquiries} total enquiries` : 'Enquiries ÷ reach'}
        />
        <StatCard
          label="Purchase Conversion"
          value={hasData ? formatPercent(summary.purchaseConversionPct) : '—'}
          icon={<ShoppingBag className="h-4 w-4" />}
          iconTone="brand"
          subtitle={hasData ? `${summary.totalPurchases} purchases` : 'Purchases ÷ enquiries'}
        />
        <StatCard
          label="Cost per Enquiry"
          value={summary.costPerEnquiry !== null ? formatINR(summary.costPerEnquiry) : '—'}
          icon={<IndianRupee className="h-4 w-4" />}
          iconTone="warning"
          subtitle={hasData ? `Total spend ${formatINR(summary.totalSpend)}` : 'Spend ÷ enquiries'}
        />
        <StatCard
          label="ROAS"
          value={summary.roas !== null ? `${summary.roas}x` : '—'}
          icon={<TrendingUp className="h-4 w-4" />}
          iconTone={summary.netProfit >= 0 ? 'emerald' : 'danger'}
          subtitle={hasData ? `Revenue ${formatINR(summary.totalRevenue)}` : 'Revenue ÷ spend'}
        />
      </div>

      {rows.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-ink-muted">
            Showing {filteredRows.length} of {rows.length} logged campaigns
          </p>
          <div className="w-48">
            <Select
              aria-label="Filter analytics by platform"
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value)}
              options={platformOptions}
            />
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 lg:grid-cols-2">
          <SkeletonCard lines={6} />
          <SkeletonCard lines={6} />
        </div>
      ) : computedRows.length === 0 ? (
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" />}
          title="No campaign metrics entered yet"
          description="Log your first campaign (impressions, reach, likes, enquiries, purchases, spend, revenue) to unlock Recharts comparisons and AI Marketing Doctor diagnostics."
          action={
            <Button
              pill
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditingRow(null);
                setModalOpen(true);
              }}
            >
              Log First Campaign
            </Button>
          }
        />
      ) : (
        <>
          <AnalyticsCharts rows={computedRows} />

          {/* Campaign Comparison Table */}
          <Card padding="none" className="overflow-hidden">
            <CardHeader className="p-5 pb-3">
              <div>
                <CardTitle>Campaign Comparison Log ({computedRows.length})</CardTitle>
                <CardDescription>All metrics calculated directly from your entered values.</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-xs">
                <thead className="border-y border-line-subtle bg-surface-elevated/60 text-[11px] uppercase tracking-wider text-ink-muted">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Campaign</th>
                    <th className="px-3 py-3 font-semibold">Platform</th>
                    <th className="px-3 py-3 font-semibold">Reach</th>
                    <th className="px-3 py-3 font-semibold">Eng. %</th>
                    <th className="px-3 py-3 font-semibold">Enquiries</th>
                    <th className="px-3 py-3 font-semibold">Purchases</th>
                    <th className="px-3 py-3 font-semibold">CPL</th>
                    <th className="px-3 py-3 font-semibold">Spend</th>
                    <th className="px-3 py-3 font-semibold">Revenue</th>
                    <th className="px-3 py-3 font-semibold">ROAS</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-subtle tabular-nums">
                  {computedRows.map((row) => (
                    <tr key={row.id} className="transition-colors hover:bg-surface-elevated/40">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-ink-primary">{row.campaign_name}</p>
                        <p className="text-[11px] text-ink-muted">{formatDate(row.recorded_date)}</p>
                      </td>
                      <td className="px-3 py-3">
                        <Badge>{row.platform}</Badge>
                      </td>
                      <td className="px-3 py-3 text-ink-secondary">
                        {row.reach.toLocaleString('en-IN')}
                      </td>
                      <td className="px-3 py-3 text-ink-primary font-medium">
                        {formatPercent(row.engagementRatePct)}
                      </td>
                      <td className="px-3 py-3 text-ink-primary">{row.enquiries}</td>
                      <td className="px-3 py-3 text-ink-primary">
                        {row.purchases}{' '}
                        <span className="text-[11px] text-ink-muted">
                          ({formatPercent(row.purchaseConversionPct, 0)})
                        </span>
                      </td>
                      <td className="px-3 py-3 text-ink-secondary">
                        {row.costPerEnquiry !== null ? formatINR(row.costPerEnquiry) : '—'}
                      </td>
                      <td className="px-3 py-3 text-ink-secondary">{formatINR(row.spend)}</td>
                      <td className="px-3 py-3 font-semibold text-status-success">
                        {formatINR(row.revenue)}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={cn(
                            'font-semibold',
                            row.roas !== null && row.roas >= 1
                              ? 'text-brand-400'
                              : row.roas !== null
                              ? 'text-status-danger'
                              : 'text-ink-muted'
                          )}
                        >
                          {row.roas !== null ? `${row.roas}x` : '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Edit ${row.campaign_name}`}
                            onClick={() => {
                              setEditingRow(row);
                              setModalOpen(true);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-status-danger hover:bg-status-danger-soft"
                            aria-label={`Delete ${row.campaign_name}`}
                            onClick={() => setDeleteTarget(row)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </>
      )}

      <MetricEntryModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        businessId={business.id}
        metric={editingRow}
        onSaved={loadMetrics}
      />

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete campaign metric?"
        footer={
          <>
            <Button variant="secondary" pill onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="danger" pill isLoading={deleting} onClick={handleConfirmDelete}>
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-secondary">
          Remove metrics for <strong className="text-ink-primary">{deleteTarget?.campaign_name}</strong>?
        </p>
      </Modal>
    </div>
  );
}
