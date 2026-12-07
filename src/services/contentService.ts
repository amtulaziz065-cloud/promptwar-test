import { requireSupabase } from '@/lib/supabase';
import { parseNonNegativeNumber, sanitizeText } from '@/lib/validators';
import type { ContentItem } from '@/types/database';

export interface SaveContentInput {
  product_id?: string | null;
  product_name: string;
  product_price: number;
  platform: string;
  language: string;
  tone: string;
  image_path?: string | null;
  product_description: string;
  instagram_caption: string;
  facebook_post: string;
  whatsapp_message: string;
  hashtags: string[];
  target_audience: string;
  campaign_idea: string;
}

export async function fetchSavedContent(businessId: string): Promise<ContentItem[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('content')
    .select('*')
    .eq('business_id', businessId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function saveContentItem(
  userId: string,
  businessId: string,
  input: SaveContentInput
): Promise<ContentItem> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('content')
    .insert({
      user_id: userId,
      business_id: businessId,
      product_id: input.product_id ?? null,
      product_name: sanitizeText(input.product_name, 140),
      product_price: parseNonNegativeNumber(input.product_price, 0),
      platform: sanitizeText(input.platform, 40),
      language: sanitizeText(input.language, 40),
      tone: sanitizeText(input.tone, 80),
      image_path: input.image_path ?? null,
      product_description: sanitizeText(input.product_description, 2000),
      instagram_caption: sanitizeText(input.instagram_caption, 2200),
      facebook_post: sanitizeText(input.facebook_post, 2200),
      whatsapp_message: sanitizeText(input.whatsapp_message, 2200),
      hashtags: input.hashtags.map((h) => sanitizeText(h, 60)).filter(Boolean).slice(0, 15),
      target_audience: sanitizeText(input.target_audience, 800),
      campaign_idea: sanitizeText(input.campaign_idea, 1200),
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function deleteContentItem(userId: string, id: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from('content').delete().eq('id', id).eq('user_id', userId);
  if (error) throw error;
}
