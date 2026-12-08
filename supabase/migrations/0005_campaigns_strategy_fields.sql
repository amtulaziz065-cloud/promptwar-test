-- ============================================================================
-- MarketMate AI — Extend campaigns table with Marketing Autopilot strategy fields
-- Existing RLS policies on public.campaigns already enforce owner-only access.
-- ============================================================================

alter table public.campaigns
  add column if not exists description text not null default '',
  add column if not exists promotional_message text not null default '',
  add column if not exists action_steps jsonb not null default '[]'::jsonb;
