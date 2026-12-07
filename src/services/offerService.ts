import { requireSupabase } from '@/lib/supabase';
import { parseNonNegativeNumber, sanitizeText } from '@/lib/validators';
import type { OfferType, SavedOffer } from '@/types/database';

export interface SaveOfferInput {
  product_id?: string | null;
  title: string;
  offer_type: OfferType;
  selling_price: number;
  product_cost: number;
  stock: number;
  budget: number;
  objective: string;
  projected_revenue: number;
  projected_profit: number;
  profit_margin_pct: number;
  is_loss: boolean;
  ai_appeal: string;
  ai_risks: string;
}

export async function fetchSavedOffers(businessId: string): Promise<SavedOffer[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('saved_offers')
    .select('*')
    .eq('business_id', businessId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function saveOffer(
  userId: string,
  businessId: string,
  input: SaveOfferInput
): Promise<SavedOffer> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('saved_offers')
    .insert({
      user_id: userId,
      business_id: businessId,
      product_id: input.product_id ?? null,
      title: sanitizeText(input.title, 160),
      offer_type: input.offer_type,
      selling_price: parseNonNegativeNumber(input.selling_price, 0),
      product_cost: parseNonNegativeNumber(input.product_cost, 0),
      stock: Math.max(0, Math.floor(input.stock)),
      budget: parseNonNegativeNumber(input.budget, 0),
      objective: sanitizeText(input.objective, 300),
      projected_revenue: Number.isFinite(input.projected_revenue) ? input.projected_revenue : 0,
      projected_profit: Number.isFinite(input.projected_profit) ? input.projected_profit : 0,
      profit_margin_pct: Number.isFinite(input.profit_margin_pct) ? input.profit_margin_pct : 0,
      is_loss: Boolean(input.is_loss),
      ai_appeal: sanitizeText(input.ai_appeal, 600),
      ai_risks: sanitizeText(input.ai_risks, 600),
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function deleteSavedOffer(userId: string, id: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('saved_offers')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw error;
}
