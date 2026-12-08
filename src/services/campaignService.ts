import { requireSupabase } from '@/lib/supabase';
import { parseNonNegativeNumber, sanitizeText } from '@/lib/validators';
import type { Campaign, CampaignStatus } from '@/types/database';

export interface CampaignInput {
  product_id?: string | null;
  name: string;
  platform: string;
  status: CampaignStatus;
  objective: string;
  budget: number;
  description: string;
  promotional_message: string;
  action_steps: string[];
}

export async function fetchCampaigns(businessId: string): Promise<Campaign[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('campaigns')
    .select('*')
    .eq('business_id', businessId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function createCampaign(
  userId: string,
  businessId: string,
  input: CampaignInput
): Promise<Campaign> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('campaigns')
    .insert({
      user_id: userId,
      business_id: businessId,
      product_id: input.product_id ?? null,
      name: sanitizeText(input.name, 160),
      platform: sanitizeText(input.platform || 'Instagram', 60),
      status: input.status,
      objective: sanitizeText(input.objective, 400),
      budget: parseNonNegativeNumber(input.budget, 0),
      description: sanitizeText(input.description, 1500),
      promotional_message: sanitizeText(input.promotional_message, 2200),
      action_steps: input.action_steps.map((s) => sanitizeText(s, 300)).filter(Boolean).slice(0, 10),
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function updateCampaign(
  userId: string,
  campaignId: string,
  updates: Partial<CampaignInput>
): Promise<Campaign> {
  const supabase = requireSupabase();
  const payload: Record<string, unknown> = {};
  if (updates.name !== undefined) payload.name = sanitizeText(updates.name, 160);
  if (updates.platform !== undefined) payload.platform = sanitizeText(updates.platform, 60);
  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.objective !== undefined) payload.objective = sanitizeText(updates.objective, 400);
  if (updates.budget !== undefined) payload.budget = parseNonNegativeNumber(updates.budget, 0);
  if (updates.description !== undefined) payload.description = sanitizeText(updates.description, 1500);
  if (updates.promotional_message !== undefined) {
    payload.promotional_message = sanitizeText(updates.promotional_message, 2200);
  }
  if (updates.action_steps !== undefined) {
    payload.action_steps = updates.action_steps
      .map((s) => sanitizeText(s, 300))
      .filter(Boolean)
      .slice(0, 10);
  }

  const { data, error } = await supabase
    .from('campaigns')
    .update(payload)
    .eq('id', campaignId)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function deleteCampaign(userId: string, campaignId: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('campaigns')
    .delete()
    .eq('id', campaignId)
    .eq('user_id', userId);
  if (error) throw error;
}
