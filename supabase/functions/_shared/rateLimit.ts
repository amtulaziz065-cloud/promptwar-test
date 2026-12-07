import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.47.10';

const WINDOW_MINUTES = 10;
const MAX_CALLS_PER_WINDOW = 20;
const MAX_CALLS_PER_DAY = 100;

export class RateLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RateLimitError';
  }
}

/**
 * Enforces per-user AI call quotas using ai_usage_logs and records the request.
 */
export async function enforceAiRateLimit(
  adminClient: SupabaseClient,
  userId: string,
  endpoint: string
): Promise<void> {
  const now = Date.now();
  const windowStart = new Date(now - WINDOW_MINUTES * 60 * 1000).toISOString();
  const dayStart = new Date(now - 24 * 60 * 60 * 1000).toISOString();

  const { count: recentCount, error: recentErr } = await adminClient
    .from('ai_usage_logs')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', windowStart);

  if (recentErr) {
    throw new Error('Unable to verify AI rate limit.');
  }

  if ((recentCount ?? 0) >= MAX_CALLS_PER_WINDOW) {
    throw new RateLimitError(
      `Rate limit reached (${MAX_CALLS_PER_WINDOW} AI requests per ${WINDOW_MINUTES} minutes). Please wait a few minutes and try again.`
    );
  }

  const { count: dailyCount, error: dailyErr } = await adminClient
    .from('ai_usage_logs')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', dayStart);

  if (dailyErr) {
    throw new Error('Unable to verify daily AI quota.');
  }

  if ((dailyCount ?? 0) >= MAX_CALLS_PER_DAY) {
    throw new RateLimitError(
      `Daily AI quota reached (${MAX_CALLS_PER_DAY} requests in 24 hours). Please try again tomorrow.`
    );
  }

  const { error: insertErr } = await adminClient.from('ai_usage_logs').insert({
    user_id: userId,
    endpoint,
  });

  if (insertErr) {
    throw new Error('Failed to record AI usage log.');
  }
}
