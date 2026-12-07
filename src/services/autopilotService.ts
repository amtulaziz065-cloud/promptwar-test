import { requireSupabase } from '@/lib/supabase';
import { sanitizeText } from '@/lib/validators';
import type { AutopilotDay, MarketingPlan } from '@/types/database';

export interface SavePlanInput {
  product_id?: string | null;
  title: string;
  goal: string;
  language: string;
  days: AutopilotDay[];
}

export async function fetchMarketingPlans(businessId: string): Promise<MarketingPlan[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('marketing_plans')
    .select('*')
    .eq('business_id', businessId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function saveMarketingPlan(
  userId: string,
  businessId: string,
  input: SavePlanInput
): Promise<MarketingPlan> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('marketing_plans')
    .insert({
      user_id: userId,
      business_id: businessId,
      product_id: input.product_id ?? null,
      title: sanitizeText(input.title, 160),
      goal: sanitizeText(input.goal, 400),
      language: sanitizeText(input.language, 40),
      days: input.days,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function updateMarketingPlan(
  userId: string,
  planId: string,
  updates: Partial<Pick<MarketingPlan, 'title' | 'goal' | 'days'>>
): Promise<MarketingPlan> {
  const supabase = requireSupabase();
  const payload: Record<string, unknown> = {};
  if (updates.title !== undefined) payload.title = sanitizeText(updates.title, 160);
  if (updates.goal !== undefined) payload.goal = sanitizeText(updates.goal, 400);
  if (updates.days !== undefined) payload.days = updates.days;

  const { data, error } = await supabase
    .from('marketing_plans')
    .update(payload)
    .eq('id', planId)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function deleteMarketingPlan(userId: string, planId: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('marketing_plans')
    .delete()
    .eq('id', planId)
    .eq('user_id', userId);
  if (error) throw error;
}
