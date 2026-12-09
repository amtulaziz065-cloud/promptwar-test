import { requireSupabase } from '@/lib/supabase';
import { sanitizeText } from '@/lib/validators';
import type { Profile } from '@/types/database';

export async function signUpWithEmail(params: {
  email: string;
  password: string;
  fullName: string;
}) {
  const supabase = requireSupabase();
  const cleanName = sanitizeText(params.fullName, 120);
  const cleanEmail = params.email.trim().toLowerCase();

  const emailRedirectTo =
    typeof window !== 'undefined' ? `${window.location.origin}/auth` : undefined;

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password: params.password,
    options: {
      data: { full_name: cleanName },
      emailRedirectTo,
    },
  });
  if (error) throw error;
  return data;
}

export async function signInWithEmail(params: { email: string; password: string }) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: params.email.trim().toLowerCase(),
    password: params.password,
  });
  if (error) throw error;
  return data;
}

export async function signOutUser() {
  const supabase = requireSupabase();
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function updateProfile(
  userId: string,
  updates: { email: string; full_name: string; phone: string }
): Promise<Profile> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .upsert(
      {
        id: userId,
        email: updates.email.trim().toLowerCase(),
        full_name: sanitizeText(updates.full_name, 120),
        phone: sanitizeText(updates.phone, 40),
      },
      { onConflict: 'id' }
    )
    .select('*')
    .single();

  if (error) throw error;
  return data;
}
