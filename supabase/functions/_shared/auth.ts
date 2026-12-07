import { createClient, type SupabaseClient, type User } from 'https://esm.sh/@supabase/supabase-js@2.47.10';

export interface AuthContext {
  user: User;
  userClient: SupabaseClient;
  adminClient: SupabaseClient;
}

/**
 * Verifies the caller's JWT against Supabase Auth.
 * Uses service_role strictly inside the Edge Function for rate-limit auditing.
 */
export async function requireAuthenticatedUser(req: Request): Promise<AuthContext> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    throw new Error('Server configuration error: missing Supabase environment variables.');
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AuthError('Missing or invalid Authorization header.');
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false },
  });

  const { data, error } = await userClient.auth.getUser();
  if (error || !data.user) {
    throw new AuthError('Unauthorized: invalid or expired session.');
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  return { user: data.user, userClient, adminClient };
}

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthError';
  }
}
