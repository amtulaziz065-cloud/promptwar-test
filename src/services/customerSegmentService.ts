import { requireSupabase } from '@/lib/supabase';
import { sanitizeText } from '@/lib/validators';
import type { CustomerSegmentItem, CustomerSegmentSet } from '@/types/database';

export async function fetchCustomerSegmentSets(
  businessId: string
): Promise<CustomerSegmentSet[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('customer_segments')
    .select('*')
    .eq('business_id', businessId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function saveCustomerSegmentSet(
  userId: string,
  businessId: string,
  input: {
    focus_goal: string;
    segments: CustomerSegmentItem[];
  }
): Promise<CustomerSegmentSet> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('customer_segments')
    .insert({
      user_id: userId,
      business_id: businessId,
      focus_goal: sanitizeText(input.focus_goal || 'General audience hypotheses', 300),
      segments: input.segments,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function deleteCustomerSegmentSet(userId: string, id: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('customer_segments')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw error;
}
