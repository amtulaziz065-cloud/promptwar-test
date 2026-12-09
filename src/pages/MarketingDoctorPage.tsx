import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  Stethoscope,
  Store,
  Target,
} from 'lucide-react';
import { PageHeader } from '@/components/layout';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  SkeletonCard,
} from '@/components/ui';
import { useBusiness } from '@/hooks/useBusiness';
import { useToast } from '@/hooks/useToast';
import { computeMetricRow, summarizeCampaignMetrics } from '@/lib/analyticsMath';
import { getErrorMessage } from '@/lib/errors';
import { formatINR, formatPercent } from '@/lib/formatters';
import { generateMarketingDoctor } from '@/services/aiService';
import { fetchCampaignMetrics } from '@/services/analyticsService';
import type { MarketingDoctorRecommendation } from '@/types/ai';
import type { CampaignMetric } from '@/types/database';

export function MarketingDoctorPage() {
  const { business, loading: businessLoading } = useBusiness();
  const { toast } = useToast();

  const [metrics, setMetrics] = useState<CampaignMetric[]>([]);
  const [loadingMetrics, setLoadingMetrics] = useState(false);
  const [diagnosing, setDiagnosing] = useState(false);
  const [recommendations, setRecommendations] = useState<MarketingDoctorRecommendation[]>([]);

  const loadMetrics = useCallback(async () => {
    if (!business) return;
    setLoadingMetrics(true);
    try {
      const list = await fetchCampaignMetrics(business.id);
      setMetrics(list);
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Unable to load campaign metrics',
        description: getErrorMessage(err, 'Please try again.'),
      });
    } finally {
      setLoadingMetrics(false);
    }
  }, [business, toast]);

  useEffect(() => {
    loadMetrics();
  }, [loadMetrics]);

  const computedRows = useMemo(() => metrics.map(computeMetricRow), [metrics]);
  const summary = useMemo(() => summarizeCampaignMetrics(metrics), [metrics]);

  const handleRunDiagnosis = async () => {
    if (!business || computedRows.length === 0) return;
    setDiagnosing(true);
    try {
      const res = await generateMarketingDoctor({
        business: {
          name: business.name,
          category: business.category,
          location: business.location,
        },
        summary: summary as unknown as Record<string, unknown>,
        campaigns: computedRows.slice(0, 15).map((r) => ({
          campaign_name: r.campaign_name,
          platform: r.platform,
          impressions: r.impressions,
          reach: r.reach,
          engagementRatePct: r.engagementRatePct,
          enquiries: r.enquiries,
          enquiryConversionPct: r.enquiryConversionPct,
          purchases: r.purchases,
          purchaseConversionPct: r.purchaseConversionPct,
          costPerEnquiry: r.costPerEnquiry,
          spend: r.spend,
          revenue: r.revenue,
          roas: r.roas,
        })),
      });
      setRecommendations(res.recommendations);
      toast({ variant: 'success', title: '3 prioritised recommendations ready' });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Diagnosis failed',
        description: getErrorMessage(err, 'Please try again.'),
      });
    } finally {
      setDiagnosing(false);
    }
  };

  if (businessLoading || loadingMetrics) {
    return (
      <div className="grid gap-4 md:grid-cols-3">
        <SkeletonCard lines={5} />
        <SkeletonCard lines={5} />
        <SkeletonCard lines={5} />
      </div>
    );
  }

  if (!business) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="AI Marketing Doctor"
          description="Get 3 prioritised action plans diagnosed from your real campaign data."
        />
        <EmptyState
          icon={<Store className="h-5 w-5" />}
          title="Set up your Business Profile first"
          description="Create your business profile and log campaign metrics so Marketing Doctor can diagnose bottlenecks."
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
        title="AI Marketing Doctor"
        description="Reads your real Analytics entries and prescribes 3 prioritised improvements."
        badge={<Badge variant="brand">Data-Backed Diagnostics</Badge>}
        actions={
          metrics.length > 0 ? (
            <Button
              pill
              isLoading={diagnosing}
              leftIcon={
                recommendations.length > 0 ? (
                  <RefreshCw className="h-4 w-4" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )
              }
              onClick={handleRunDiagnosis}
            >
              {recommendations.length > 0 ? 'Re-run Diagnosis' : 'Run Marketing Diagnosis'}
            </Button>
          ) : undefined
        }
      />

      {metrics.length === 0 ? (
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" />}
          title="Log at least 1 campaign in Analytics first"
          description="Marketing Doctor never guesses from fake numbers. Enter your real impressions, reach, enquiries, purchases, spend, and revenue in Analytics to get an accurate diagnosis."
          action={
            <Link to="/app/analytics">
              <Button pill>Go to Analytics</Button>
            </Link>
          }
        />
      ) : (
        <>
          <Alert variant="info" title={`Diagnosing ${metrics.length} real campaign records`}>
            Current baseline: {formatPercent(summary.avgEngagementRatePct)} engagement ·{' '}
            {formatPercent(summary.purchaseConversionPct)} purchase conversion ·{' '}
            {summary.costPerEnquiry !== null ? `${formatINR(summary.costPerEnquiry)} CPL` : 'No CPL yet'} ·{' '}
            {summary.roas !== null ? `${summary.roas}x ROAS` : 'No spend recorded'}.
          </Alert>

          {diagnosing ? (
            <div className="grid gap-5 lg:grid-cols-3">
              <SkeletonCard lines={6} />
              <SkeletonCard lines={6} />
              <SkeletonCard lines={6} />
            </div>
          ) : recommendations.length === 0 ? (
            <EmptyState
              icon={<Stethoscope className="h-5 w-5" />}
              title="Ready to diagnose your campaigns"
              description="Click Run Marketing Diagnosis above. Gemini will inspect your real conversion funnel and return 3 ranked fixes."
              action={
                <Button pill leftIcon={<Sparkles className="h-4 w-4" />} onClick={handleRunDiagnosis}>
                  Run Marketing Diagnosis
                </Button>
              }
            />
          ) : (
            <div className="grid gap-5 lg:grid-cols-3">
              {recommendations.map((rec, idx) => (
                <Card key={idx} glow={rec.priority === 1} interactive padding="lg" className="flex flex-col">
                  <CardHeader className="mb-3">
                    <Badge
                      variant={
                        rec.priority === 1 ? 'danger' : rec.priority === 2 ? 'warning' : 'brand'
                      }
                    >
                      Priority #{rec.priority}
                    </Badge>
                  </CardHeader>

                  <CardTitle className="text-base">{rec.problem}</CardTitle>

                  <CardContent className="mt-4 flex-1 space-y-3.5 text-xs">
                    <div>
                      <p className="font-semibold text-ink-primary">Why it matters</p>
                      <p className="mt-1 leading-relaxed text-ink-secondary">{rec.why_it_matters}</p>
                    </div>

                    <div className="rounded-md border border-line-brand/40 bg-brand-500/8 p-3">
                      <p className="flex items-center gap-1.5 font-semibold text-brand-400">
                        <Target className="h-3.5 w-3.5" />
                        Recommended Action
                      </p>
                      <p className="mt-1 leading-relaxed text-ink-primary">{rec.recommended_action}</p>
                    </div>

                    <div className="rounded-md border border-line-subtle bg-surface-elevated/60 p-3">
                      <p className="flex items-center gap-1.5 font-semibold text-status-success">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Expected Benefit
                      </p>
                      <p className="mt-1 leading-relaxed text-ink-secondary">{rec.expected_benefit}</p>
                    </div>

                    <div>
                      <p className="flex items-center gap-1.5 font-semibold text-ink-primary">
                        <Activity className="h-3.5 w-3.5 text-status-info" />
                        How to Measure It
                      </p>
                      <p className="mt-1 leading-relaxed text-ink-secondary">{rec.how_to_measure}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
