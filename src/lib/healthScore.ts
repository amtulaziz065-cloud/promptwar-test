import type { AnalyticsSummary } from './analyticsMath';
import type { Business, MarketingPlan } from '@/types/database';

export interface HealthPillar {
  key: 'consistency' | 'engagement' | 'performance' | 'activity';
  label: string;
  score: number;
  maxScore: number;
  formula: string;
  statusNote: string;
}

export interface MarketingHealthReport {
  totalScore: number;
  grade: 'Needs Setup' | 'Early Stage' | 'Growing' | 'Strong';
  pillars: HealthPillar[];
}

/**
 * Transparent, deterministic 0–100 Marketing Health Score.
 * Every point comes from real stored business, content, autopilot, offer, and analytics data.
 */
export function calculateMarketingHealthScore(params: {
  business: Business | null;
  productsCount: number;
  savedContentCount: number;
  plans: MarketingPlan[];
  campaignsCount?: number;
  savedOffersCount: number;
  analytics: AnalyticsSummary;
}): MarketingHealthReport {
  const {
    business,
    productsCount,
    savedContentCount,
    plans,
    campaignsCount = 0,
    savedOffersCount,
    analytics,
  } = params;

  // 1. Content Consistency (0–25): completed autopilot days + saved AI content pieces
  const completedDays = plans.reduce(
    (sum, p) => sum + (Array.isArray(p.days) ? p.days.filter((d) => d.completed).length : 0),
    0
  );
  const consistencyFromDays = Math.min(15, Math.round((completedDays / 7) * 15));
  const consistencyFromContent = Math.min(10, savedContentCount * 3);
  const consistencyScore = Math.min(25, consistencyFromDays + consistencyFromContent);

  // 2. Engagement (0–25): based on real average engagement rate (5%+ earns full 25 pts)
  const engagementScore =
    analytics.totalCampaigns === 0
      ? 0
      : Math.min(25, Math.round((analytics.avgEngagementRatePct / 5) * 25));

  // 3. Campaign Performance (0–25): ROAS (up to 15 pts at 3x ROAS) + Purchase Conversion (up to 10 pts at 20%)
  const roasPts =
    analytics.roas !== null ? Math.min(15, Math.round((analytics.roas / 3) * 15)) : 0;
  const purchasePts =
    analytics.totalEnquiries > 0
      ? Math.min(10, Math.round((analytics.purchaseConversionPct / 20) * 10))
      : 0;
  const performanceScore = analytics.totalCampaigns === 0 ? 0 : Math.min(25, roasPts + purchasePts);

  // 4. Marketing Activity (0–25): business profile (7) + products (6) + offers/campaigns (6) + logged metrics (6)
  const profilePts = business ? 7 : 0;
  const productPts = Math.min(6, productsCount * 2);
  const offerOrCampaignPts = Math.min(6, (savedOffersCount + campaignsCount) * 2);
  const metricLogPts = Math.min(6, analytics.totalCampaigns * 2);
  const activityScore = Math.min(25, profilePts + productPts + offerOrCampaignPts + metricLogPts);

  const totalScore = Math.min(
    100,
    consistencyScore + engagementScore + performanceScore + activityScore
  );

  let grade: MarketingHealthReport['grade'] = 'Needs Setup';
  if (totalScore >= 75) grade = 'Strong';
  else if (totalScore >= 45) grade = 'Growing';
  else if (totalScore >= 15) grade = 'Early Stage';

  return {
    totalScore,
    grade,
    pillars: [
      {
        key: 'consistency',
        label: 'Content Consistency',
        score: consistencyScore,
        maxScore: 25,
        formula: 'Up to 15 pts from completed 7-Day Autopilot days + up to 10 pts from saved AI content.',
        statusNote: `${completedDays} autopilot days completed · ${savedContentCount} saved content kits`,
      },
      {
        key: 'engagement',
        label: 'Engagement',
        score: engagementScore,
        maxScore: 25,
        formula: 'Scaled from your real average engagement rate (5.0% engagement = 25/25 pts).',
        statusNote:
          analytics.totalCampaigns > 0
            ? `${analytics.avgEngagementRatePct}% avg engagement rate`
            : 'Log campaign metrics in Analytics to score',
      },
      {
        key: 'performance',
        label: 'Campaign Performance',
        score: performanceScore,
        maxScore: 25,
        formula: 'Up to 15 pts for ROAS (3.0x = full) + up to 10 pts for purchase conversion (20% = full).',
        statusNote:
          analytics.totalCampaigns > 0
            ? `${analytics.roas !== null ? `${analytics.roas}x ROAS` : 'No spend'} · ${analytics.purchaseConversionPct}% purchase conv.`
            : 'Log spend, enquiries & purchases to score',
      },
      {
        key: 'activity',
        label: 'Marketing Activity',
        score: activityScore,
        maxScore: 25,
        formula: 'Business profile (7 pts) + Products (up to 6) + Offers & Campaigns (up to 6) + Metric logs (up to 6).',
        statusNote: `${productsCount} products · ${savedOffersCount} offers · ${campaignsCount} campaigns · ${analytics.totalCampaigns} metric logs`,
      },
    ],
  };
}
