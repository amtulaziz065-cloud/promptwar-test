-- ============================================================================
-- MarketMate AI — Customer Segments Persistence + RLS
-- Stores AI-generated customer segment hypotheses per business.
-- ============================================================================

create table if not exists public.customer_segments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  focus_goal text not null default '',
  segments jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_customer_segments_business_id
  on public.customer_segments(business_id);
create index if not exists idx_customer_segments_user_id
  on public.customer_segments(user_id);

drop trigger if exists trg_customer_segments_updated_at on public.customer_segments;
create trigger trg_customer_segments_updated_at
  before update on public.customer_segments
  for each row execute function public.set_updated_at();

alter table public.customer_segments enable row level security;

drop policy if exists "customer_segments_select_own" on public.customer_segments;
create policy "customer_segments_select_own"
  on public.customer_segments for select
  using (auth.uid() = user_id and public.owns_business(business_id));

drop policy if exists "customer_segments_insert_own" on public.customer_segments;
create policy "customer_segments_insert_own"
  on public.customer_segments for insert
  with check (auth.uid() = user_id and public.owns_business(business_id));

drop policy if exists "customer_segments_update_own" on public.customer_segments;
create policy "customer_segments_update_own"
  on public.customer_segments for update
  using (auth.uid() = user_id and public.owns_business(business_id))
  with check (auth.uid() = user_id and public.owns_business(business_id));

drop policy if exists "customer_segments_delete_own" on public.customer_segments;
create policy "customer_segments_delete_own"
  on public.customer_segments for delete
  using (auth.uid() = user_id and public.owns_business(business_id));
