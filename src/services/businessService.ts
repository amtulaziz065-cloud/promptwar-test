import { requireSupabase } from '@/lib/supabase';
import { parseNonNegativeNumber, sanitizeText } from '@/lib/validators';
import type { Business } from '@/types/database';

export interface BusinessInput {
  name: string;
  category: string;
  location: string;
  description: string;
  contact: string;
  target_audience: string;
  monthly_marketing_budget: number;
}

export async function fetchMyBusiness(userId: string): Promise<Business | null> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('businesses')
    .select(
      'id, user_id, name, category, location, description, contact, target_audience, monthly_marketing_budget, created_at, updated_at'
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function upsertBusiness(
  userId: string,
  payload: BusinessInput,
  existingId?: string,
  userEmail = ''
): Promise<Business> {
  const supabase = requireSupabase();

  // Ensure parent profile row exists if user signed up prior to migration trigger
  const { error: profileError } = await supabase.from('profiles').upsert(
    {
      id: userId,
      email: userEmail.trim().toLowerCase(),
    },
    { onConflict: 'id', ignoreDuplicates: true }
  );
  if (profileError) throw profileError;

  const record = {
    user_id: userId,
    name: sanitizeText(payload.name, 120),
    category: sanitizeText(payload.category, 80),
    location: sanitizeText(payload.location, 120),
    description: sanitizeText(payload.description, 1500),
    contact: sanitizeText(payload.contact, 160),
    target_audience: sanitizeText(payload.target_audience, 500),
    monthly_marketing_budget: parseNonNegativeNumber(payload.monthly_marketing_budget, 0),
  };

  if (existingId) {
    const { data, error } = await supabase
      .from('businesses')
      .update(record)
      .eq('id', existingId)
      .eq('user_id', userId)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  }

  const { data, error } = await supabase
    .from('businesses')
    .insert(record)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}
