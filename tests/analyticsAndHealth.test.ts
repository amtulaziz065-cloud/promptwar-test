import assert from 'node:assert/strict';
import test from 'node:test';
import { computeMetricRow, summarizeCampaignMetrics } from '../src/lib/analyticsMath.ts';
import { calculateMarketingHealthScore } from '../src/lib/healthScore.ts';
import type { Business, CampaignMetric, MarketingPlan } from '../src/types/database.ts';

function makeMetric(overrides: Partial<CampaignMetric> = {}): CampaignMetric {
  return {
    id: 'm1',
    business_id: 'b1',
    user_id: 'u1',
    campaign_id: null,
    campaign_name: 'Test Campaign',
    platform: 'Instagram',
    recorded_date: '2026-12-08',
    impressions: 2000,
    reach: 1000,
    likes: 40,
    comments: 5,
    shares: 5,
    enquiries: 20,
    purchases: 4,
    spend: 1000,
    revenue: 3000,
    notes: '',
    created_at: '2026-12-08T00:00:00Z',
    updated_at: '2026-12-08T00:00:00Z',
    ...overrides,
  };
}

test('computeMetricRow & summarizeCampaignMetrics calculate exact KPIs', () => {
  const row = computeMetricRow(makeMetric());
  assert.equal(row.engagementTotal, 50);
  assert.equal(row.engagementRatePct, 5);
  assert.equal(row.enquiryConversionPct, 2);
  assert.equal(row.purchaseConversionPct, 20);
  assert.equal(row.costPerEnquiry, 50);
  assert.equal(row.roas, 3);
  assert.equal(row.netProfit, 2000);

  const summary = summarizeCampaignMetrics([
    makeMetric(),
    makeMetric({
      id: 'm2',
      reach: 500,
      likes: 10,
      comments: 0,
      shares: 0,
      enquiries: 10,
      purchases: 2,
      spend: 500,
      revenue: 1500,
    }),
  ]);

  assert.equal(summary.totalCampaigns, 2);
  assert.equal(summary.totalEngagements, 60);
  assert.equal(summary.totalReach, 1500);
  assert.equal(summary.avgEngagementRatePct, 4);
  assert.equal(summary.enquiryConversionPct, 2);
  assert.equal(summary.purchaseConversionPct, 20);
  assert.equal(summary.costPerEnquiry, 50);
  assert.equal(summary.roas, 3);
  assert.equal(summary.netProfit, 3000);
});

test('summarizeCampaignMetrics handles zero/empty data without NaN', () => {
  const empty = summarizeCampaignMetrics([]);
  assert.equal(empty.totalCampaigns, 0);
  assert.equal(empty.avgEngagementRatePct, 0);
  assert.equal(empty.costPerEnquiry, null);
  assert.equal(empty.roas, null);

  const zeroSpend = computeMetricRow(makeMetric({ spend: 0, enquiries: 0, reach: 0, impressions: 0 }));
  assert.equal(zeroSpend.engagementRatePct, 0);
  assert.equal(zeroSpend.costPerEnquiry, null);
  assert.equal(zeroSpend.roas, null);
});

test('calculateMarketingHealthScore returns 0 on empty workspace and 100 on strong activity', () => {
  const emptySummary = summarizeCampaignMetrics([]);
  const emptyHealth = calculateMarketingHealthScore({
    business: null,
    productsCount: 0,
    savedContentCount: 0,
    plans: [],
    campaignsCount: 0,
    savedOffersCount: 0,
    analytics: emptySummary,
  });

  assert.equal(emptyHealth.totalScore, 0);
  assert.equal(emptyHealth.grade, 'Needs Setup');
  assert.equal(emptyHealth.pillars.length, 4);

  const fakeBusiness: Business = {
    id: 'b1',
    user_id: 'u1',
    name: 'Test Cafe',
    category: 'Café & Bakery',
    location: 'Bengaluru',
    description: 'Fresh coffee',
    contact: '9876543210',
    target_audience: 'Local commuters',
    monthly_marketing_budget: 5000,
    created_at: '',
    updated_at: '',
  };

  const completedPlan: MarketingPlan = {
    id: 'p1',
    business_id: 'b1',
    user_id: 'u1',
    product_id: null,
    title: 'Sprint',
    goal: 'Growth',
    language: 'English',
    days: Array.from({ length: 7 }, (_, i) => ({
      day: i + 1,
      theme: `Day ${i + 1}`,
      platform: 'Instagram',
      caption: 'Hello',
      visual_idea: 'Photo',
      cta: 'DM us',
      hashtags: ['#cafe'],
      completed: true,
    })),
    created_at: '',
    updated_at: '',
  };

  const strongSummary = summarizeCampaignMetrics([
    makeMetric(),
    makeMetric({ id: 'm2' }),
    makeMetric({ id: 'm3' }),
  ]);

  const strongHealth = calculateMarketingHealthScore({
    business: fakeBusiness,
    productsCount: 3,
    savedContentCount: 4,
    plans: [completedPlan],
    campaignsCount: 2,
    savedOffersCount: 2,
    analytics: strongSummary,
  });

  assert.equal(strongHealth.totalScore, 100);
  assert.equal(strongHealth.grade, 'Strong');
});
