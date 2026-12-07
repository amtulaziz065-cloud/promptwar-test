import type { CampaignMetric } from '@/types/database';

export interface ComputedCampaignRow extends CampaignMetric {
  engagementTotal: number;
  engagementRatePct: number;
  enquiryConversionPct: number;
  purchaseConversionPct: number;
  costPerEnquiry: number | null;
  roas: number | null;
  netProfit: number;
}

export interface AnalyticsSummary {
  totalCampaigns: number;
  totalImpressions: number;
  totalReach: number;
  totalEngagements: number;
  totalEnquiries: number;
  totalPurchases: number;
  totalSpend: number;
  totalRevenue: number;
  netProfit: number;
  avgEngagementRatePct: number;
  enquiryConversionPct: number;
  purchaseConversionPct: number;
  costPerEnquiry: number | null;
  roas: number | null;
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export function computeMetricRow(row: CampaignMetric): ComputedCampaignRow {
  const engagementTotal = row.likes + row.comments + row.shares;
  const audienceBase = row.reach > 0 ? row.reach : row.impressions;

  const engagementRatePct =
    audienceBase > 0 ? round2((engagementTotal / audienceBase) * 100) : 0;
  const enquiryConversionPct =
    audienceBase > 0 ? round2((row.enquiries / audienceBase) * 100) : 0;
  const purchaseConversionPct =
    row.enquiries > 0 ? round2((row.purchases / row.enquiries) * 100) : 0;
  const costPerEnquiry = row.enquiries > 0 ? round2(row.spend / row.enquiries) : null;
  const roas = row.spend > 0 ? round2(row.revenue / row.spend) : null;
  const netProfit = round2(row.revenue - row.spend);

  return {
    ...row,
    engagementTotal,
    engagementRatePct,
    enquiryConversionPct,
    purchaseConversionPct,
    costPerEnquiry,
    roas,
    netProfit,
  };
}

export function summarizeCampaignMetrics(rows: CampaignMetric[]): AnalyticsSummary {
  const totals = rows.reduce(
    (acc, r) => {
      acc.impressions += r.impressions;
      acc.reach += r.reach;
      acc.engagements += r.likes + r.comments + r.shares;
      acc.enquiries += r.enquiries;
      acc.purchases += r.purchases;
      acc.spend += r.spend;
      acc.revenue += r.revenue;
      return acc;
    },
    {
      impressions: 0,
      reach: 0,
      engagements: 0,
      enquiries: 0,
      purchases: 0,
      spend: 0,
      revenue: 0,
    }
  );

  const audienceBase = totals.reach > 0 ? totals.reach : totals.impressions;

  return {
    totalCampaigns: rows.length,
    totalImpressions: totals.impressions,
    totalReach: totals.reach,
    totalEngagements: totals.engagements,
    totalEnquiries: totals.enquiries,
    totalPurchases: totals.purchases,
    totalSpend: round2(totals.spend),
    totalRevenue: round2(totals.revenue),
    netProfit: round2(totals.revenue - totals.spend),
    avgEngagementRatePct:
      audienceBase > 0 ? round2((totals.engagements / audienceBase) * 100) : 0,
    enquiryConversionPct:
      audienceBase > 0 ? round2((totals.enquiries / audienceBase) * 100) : 0,
    purchaseConversionPct:
      totals.enquiries > 0 ? round2((totals.purchases / totals.enquiries) * 100) : 0,
    costPerEnquiry:
      totals.enquiries > 0 ? round2(totals.spend / totals.enquiries) : null,
    roas: totals.spend > 0 ? round2(totals.revenue / totals.spend) : null,
  };
}
