import { requireSupabase } from '@/lib/supabase';
import { parseNonNegativeNumber, sanitizeText } from '@/lib/validators';
import type { CampaignMetric } from '@/types/database';

export interface CampaignMetricInput {
  campaign_name: string;
  platform: string;
  recorded_date: string;
  impressions: number;
  reach: number;
  likes: number;
  comments: number;
  shares: number;
  enquiries: number;
  purchases: number;
  spend: number;
  revenue: number;
  notes: string;
}

export async function fetchCampaignMetrics(businessId: string): Promise<CampaignMetric[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('campaign_metrics')
    .select('*')
    .eq('business_id', businessId)
    .order('recorded_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

function toDbPayload(input: CampaignMetricInput) {
  return {
    campaign_name: sanitizeText(input.campaign_name, 160),
    platform: sanitizeText(input.platform || 'Instagram', 40),
    recorded_date: input.recorded_date || new Date().toISOString().slice(0, 10),
    impressions: Math.floor(parseNonNegativeNumber(input.impressions, 0)),
    reach: Math.floor(parseNonNegativeNumber(input.reach, 0)),
    likes: Math.floor(parseNonNegativeNumber(input.likes, 0)),
    comments: Math.floor(parseNonNegativeNumber(input.comments, 0)),
    shares: Math.floor(parseNonNegativeNumber(input.shares, 0)),
    enquiries: Math.floor(parseNonNegativeNumber(input.enquiries, 0)),
    purchases: Math.floor(parseNonNegativeNumber(input.purchases, 0)),
    spend: parseNonNegativeNumber(input.spend, 0),
    revenue: parseNonNegativeNumber(input.revenue, 0),
    notes: sanitizeText(input.notes, 500),
  };
}

export async function createCampaignMetric(
  userId: string,
  businessId: string,
  input: CampaignMetricInput
): Promise<CampaignMetric> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('campaign_metrics')
    .insert({
      user_id: userId,
      business_id: businessId,
      ...toDbPayload(input),
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function updateCampaignMetric(
  userId: string,
  id: string,
  input: CampaignMetricInput
): Promise<CampaignMetric> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('campaign_metrics')
    .update(toDbPayload(input))
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function deleteCampaignMetric(userId: string, id: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('campaign_metrics')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);

  if (error) throw error;
}
