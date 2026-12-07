-- ============================================================================
-- MarketMate AI — Row Level Security (RLS) Policies
-- Every table restricts access strictly to the owning authenticated user.
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.products enable row level security;
alter table public.campaigns enable row level security;
alter table public.content enable row level security;
alter table public.marketing_plans enable row level security;
alter table public.campaign_metrics enable row level security;
alter table public.saved_offers enable row level security;
alter table public.ai_usage_logs enable row level security;

-- Ownership helpers (prevent cross-tenant FK references)
create or replace function public.owns_business(target_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.businesses b
    where b.id = target_business_id
      and b.user_id = auth.uid()
  );
$$;

create or replace function public.owns_product(target_product_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select target_product_id is null or exists (
    select 1
    from public.products p
    where p.id = target_product_id
      and p.user_id = auth.uid()
  );
$$;

create or replace function public.owns_campaign(target_campaign_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select target_campaign_id is null or exists (
    select 1
    from public.campaigns c
    where c.id = target_campaign_id
      and c.user_id = auth.uid()
  );
$$;

-- profiles
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- businesses
drop policy if exists "businesses_select_own" on public.businesses;
create policy "businesses_select_own"
  on public.businesses for select
  using (auth.uid() = user_id);

drop policy if exists "businesses_insert_own" on public.businesses;
create policy "businesses_insert_own"
  on public.businesses for insert
  with check (auth.uid() = user_id);

drop policy if exists "businesses_update_own" on public.businesses;
create policy "businesses_update_own"
  on public.businesses for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "businesses_delete_own" on public.businesses;
create policy "businesses_delete_own"
  on public.businesses for delete
  using (auth.uid() = user_id);

-- products
drop policy if exists "products_select_own" on public.products;
create policy "products_select_own"
  on public.products for select
  using (auth.uid() = user_id and public.owns_business(business_id));

drop policy if exists "products_insert_own" on public.products;
create policy "products_insert_own"
  on public.products for insert
  with check (auth.uid() = user_id and public.owns_business(business_id));

drop policy if exists "products_update_own" on public.products;
create policy "products_update_own"
  on public.products for update
  using (auth.uid() = user_id and public.owns_business(business_id))
  with check (auth.uid() = user_id and public.owns_business(business_id));

drop policy if exists "products_delete_own" on public.products;
create policy "products_delete_own"
  on public.products for delete
  using (auth.uid() = user_id and public.owns_business(business_id));

-- campaigns
drop policy if exists "campaigns_select_own" on public.campaigns;
create policy "campaigns_select_own"
  on public.campaigns for select
  using (auth.uid() = user_id and public.owns_business(business_id));

drop policy if exists "campaigns_insert_own" on public.campaigns;
create policy "campaigns_insert_own"
  on public.campaigns for insert
  with check (
    auth.uid() = user_id
    and public.owns_business(business_id)
    and public.owns_product(product_id)
  );

drop policy if exists "campaigns_update_own" on public.campaigns;
create policy "campaigns_update_own"
  on public.campaigns for update
  using (auth.uid() = user_id and public.owns_business(business_id))
  with check (
    auth.uid() = user_id
    and public.owns_business(business_id)
    and public.owns_product(product_id)
  );

drop policy if exists "campaigns_delete_own" on public.campaigns;
create policy "campaigns_delete_own"
  on public.campaigns for delete
  using (auth.uid() = user_id and public.owns_business(business_id));

-- content
drop policy if exists "content_select_own" on public.content;
create policy "content_select_own"
  on public.content for select
  using (auth.uid() = user_id and public.owns_business(business_id));

drop policy if exists "content_insert_own" on public.content;
create policy "content_insert_own"
  on public.content for insert
  with check (
    auth.uid() = user_id
    and public.owns_business(business_id)
    and public.owns_product(product_id)
    and public.owns_campaign(campaign_id)
  );

drop policy if exists "content_update_own" on public.content;
create policy "content_update_own"
  on public.content for update
  using (auth.uid() = user_id and public.owns_business(business_id))
  with check (
    auth.uid() = user_id
    and public.owns_business(business_id)
    and public.owns_product(product_id)
    and public.owns_campaign(campaign_id)
  );

drop policy if exists "content_delete_own" on public.content;
create policy "content_delete_own"
  on public.content for delete
  using (auth.uid() = user_id and public.owns_business(business_id));

-- marketing_plans
drop policy if exists "marketing_plans_select_own" on public.marketing_plans;
create policy "marketing_plans_select_own"
  on public.marketing_plans for select
  using (auth.uid() = user_id and public.owns_business(business_id));

drop policy if exists "marketing_plans_insert_own" on public.marketing_plans;
create policy "marketing_plans_insert_own"
  on public.marketing_plans for insert
  with check (
    auth.uid() = user_id
    and public.owns_business(business_id)
    and public.owns_product(product_id)
  );

drop policy if exists "marketing_plans_update_own" on public.marketing_plans;
create policy "marketing_plans_update_own"
  on public.marketing_plans for update
  using (auth.uid() = user_id and public.owns_business(business_id))
  with check (
    auth.uid() = user_id
    and public.owns_business(business_id)
    and public.owns_product(product_id)
  );

drop policy if exists "marketing_plans_delete_own" on public.marketing_plans;
create policy "marketing_plans_delete_own"
  on public.marketing_plans for delete
  using (auth.uid() = user_id and public.owns_business(business_id));

-- campaign_metrics
drop policy if exists "campaign_metrics_select_own" on public.campaign_metrics;
create policy "campaign_metrics_select_own"
  on public.campaign_metrics for select
  using (auth.uid() = user_id and public.owns_business(business_id));

drop policy if exists "campaign_metrics_insert_own" on public.campaign_metrics;
create policy "campaign_metrics_insert_own"
  on public.campaign_metrics for insert
  with check (
    auth.uid() = user_id
    and public.owns_business(business_id)
    and public.owns_campaign(campaign_id)
  );

drop policy if exists "campaign_metrics_update_own" on public.campaign_metrics;
create policy "campaign_metrics_update_own"
  on public.campaign_metrics for update
  using (auth.uid() = user_id and public.owns_business(business_id))
  with check (
    auth.uid() = user_id
    and public.owns_business(business_id)
    and public.owns_campaign(campaign_id)
  );

drop policy if exists "campaign_metrics_delete_own" on public.campaign_metrics;
create policy "campaign_metrics_delete_own"
  on public.campaign_metrics for delete
  using (auth.uid() = user_id and public.owns_business(business_id));

-- saved_offers
drop policy if exists "saved_offers_select_own" on public.saved_offers;
create policy "saved_offers_select_own"
  on public.saved_offers for select
  using (auth.uid() = user_id and public.owns_business(business_id));

drop policy if exists "saved_offers_insert_own" on public.saved_offers;
create policy "saved_offers_insert_own"
  on public.saved_offers for insert
  with check (
    auth.uid() = user_id
    and public.owns_business(business_id)
    and public.owns_product(product_id)
  );

drop policy if exists "saved_offers_update_own" on public.saved_offers;
create policy "saved_offers_update_own"
  on public.saved_offers for update
  using (auth.uid() = user_id and public.owns_business(business_id))
  with check (
    auth.uid() = user_id
    and public.owns_business(business_id)
    and public.owns_product(product_id)
  );

drop policy if exists "saved_offers_delete_own" on public.saved_offers;
create policy "saved_offers_delete_own"
  on public.saved_offers for delete
  using (auth.uid() = user_id and public.owns_business(business_id));

-- ai_usage_logs (read & insert own logs; updates/deletes denied)
drop policy if exists "ai_usage_logs_select_own" on public.ai_usage_logs;
create policy "ai_usage_logs_select_own"
  on public.ai_usage_logs for select
  using (auth.uid() = user_id);

drop policy if exists "ai_usage_logs_insert_own" on public.ai_usage_logs;
create policy "ai_usage_logs_insert_own"
  on public.ai_usage_logs for insert
  with check (auth.uid() = user_id);
