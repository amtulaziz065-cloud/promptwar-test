interface SupabaseLikeError {
  message?: string;
  code?: string;
  details?: string | null;
  hint?: string | null;
}

/**
 * Extracts a human-readable diagnostic message from standard Errors and
 * Supabase PostgrestError / AuthError plain objects without swallowing details.
 */
export function getErrorMessage(err: unknown, fallback = 'An unexpected error occurred.'): string {
  if (!err) return fallback;
  if (typeof err === 'string') return err || fallback;

  if (err instanceof Error && err.message) {
    return err.message;
  }

  if (typeof err === 'object') {
    const obj = err as SupabaseLikeError;
    const msg = typeof obj.message === 'string' ? obj.message.trim() : '';
    const code = typeof obj.code === 'string' ? obj.code.trim() : '';
    const hint = typeof obj.hint === 'string' ? obj.hint.trim() : '';

    if (code === 'PGRST205' || code === '42P01') {
      return `${msg || 'Required database table is missing'} (${code}). Run the SQL migrations in supabase/migrations/ inside your Supabase SQL Editor.`;
    }

    if (msg) {
      return [code ? `[${code}] ${msg}` : msg, hint].filter(Boolean).join(' — ');
    }
  }

  return fallback;
}
