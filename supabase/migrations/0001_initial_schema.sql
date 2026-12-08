-- ============================================================================
-- MarketMate AI — Initial PostgreSQL Schema
-- Tables: profiles, businesses, products, campaigns, content,
--         marketing_plans, campaign_metrics, saved_offers, ai_usage_logs
-- ============================================================================

create extension if not exists "pgcrypto";

-- Shared updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  phone text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Automatically create a profile row whenever a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for any auth users created before this migration ran
insert into public.profiles (id, full_name, email)
select
  u.id,
  coalesce(u.raw_user_meta_data ->> 'full_name', ''),
  coalesce(u.email, '')
from auth.users u
on conflict (id) do nothing;

-- 2. businesses
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 2 and 120),
  category text not null check (char_length(trim(category)) between 2 and 80),
  location text not null check (char_length(trim(location)) between 2 and 120),
  description text not null default '',
  contact text not null default '',
  target_audience text not null default '',
  monthly_marketing_budget numeric(12, 2) not null default 0 check (monthly_marketing_budget >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_businesses_user_id on public.businesses(user_id);

drop trigger if exists trg_businesses_updated_at on public.businesses;
create trigger trg_businesses_updated_at
  before update on public.businesses
  for each row execute function public.set_updated_at();

-- 3. products
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 2 and 140),
  category text not null default 'General',
  price numeric(12, 2) not null check (price >= 0),
  cost_price numeric(12, 2) not null default 0 check (cost_price >= 0),
  description text not null default '',
  image_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_business_id on public.products(business_id);
create index if not exists idx_products_user_id on public.products(user_id);

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- 4. campaigns
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  name text not null check (char_length(trim(name)) between 2 and 160),
  platform text not null default 'Instagram',
  status text not null default 'active' check (status in ('draft', 'active', 'paused', 'completed')),
  objective text not null default '',
  budget numeric(12, 2) not null default 0 check (budget >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_campaigns_business_id on public.campaigns(business_id);
create index if not exists idx_campaigns_user_id on public.campaigns(user_id);

drop trigger if exists trg_campaigns_updated_at on public.campaigns;
create trigger trg_campaigns_updated_at
  before update on public.campaigns
  for each row execute function public.set_updated_at();

-- 5. content (Photo-to-Marketing AI saved outputs & custom content)
create table if not exists public.content (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  campaign_id uuid references public.campaigns(id) on delete set null,
  product_name text not null,
  product_price numeric(12, 2) not null default 0 check (product_price >= 0),
  platform text not null,
  language text not null default 'English',
  tone text not null default 'Friendly & Local',
  image_path text,
  product_description text not null default '',
  instagram_caption text not null default '',
  facebook_post text not null default '',
  whatsapp_message text not null default '',
  hashtags text[] not null default '{}',
  target_audience text not null default '',
  campaign_idea text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_content_business_id on public.content(business_id);
create index if not exists idx_content_user_id on public.content(user_id);

drop trigger if exists trg_content_updated_at on public.content;
create trigger trg_content_updated_at
  before update on public.content
  for each row execute function public.set_updated_at();

-- 6. marketing_plans (7-Day Marketing Autopilot plans)
create table if not exists public.marketing_plans (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  title text not null check (char_length(trim(title)) between 2 and 160),
  goal text not null default '',
  language text not null default 'English',
  days jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_marketing_plans_business_id on public.marketing_plans(business_id);
create index if not exists idx_marketing_plans_user_id on public.marketing_plans(user_id);

drop trigger if exists trg_marketing_plans_updated_at on public.marketing_plans;
create trigger trg_marketing_plans_updated_at
  before update on public.marketing_plans
  for each row execute function public.set_updated_at();

-- 7. campaign_metrics (Real manual analytics entries)
create table if not exists public.campaign_metrics (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  campaign_id uuid references public.campaigns(id) on delete set null,
  campaign_name text not null check (char_length(trim(campaign_name)) between 2 and 160),
  platform text not null default 'Instagram',
  recorded_date date not null default current_date,
  impressions integer not null default 0 check (impressions >= 0),
  reach integer not null default 0 check (reach >= 0),
  likes integer not null default 0 check (likes >= 0),
  comments integer not null default 0 check (comments >= 0),
  shares integer not null default 0 check (shares >= 0),
  enquiries integer not null default 0 check (enquiries >= 0),
  purchases integer not null default 0 check (purchases >= 0),
  spend numeric(12, 2) not null default 0 check (spend >= 0),
  revenue numeric(12, 2) not null default 0 check (revenue >= 0),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_campaign_metrics_business_id on public.campaign_metrics(business_id);
create index if not exists idx_campaign_metrics_user_id on public.campaign_metrics(user_id);
create index if not exists idx_campaign_metrics_date on public.campaign_metrics(recorded_date desc);

drop trigger if exists trg_campaign_metrics_updated_at on public.campaign_metrics;
create trigger trg_campaign_metrics_updated_at
  before update on public.campaign_metrics
  for each row execute function public.set_updated_at();

-- 8. saved_offers (Smart Offer Simulator results)
create table if not exists public.saved_offers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  title text not null check (char_length(trim(title)) between 2 and 160),
  offer_type text not null check (offer_type in ('discount', 'bogo', 'bundle', 'free_delivery', 'limited_time')),
  selling_price numeric(12, 2) not null check (selling_price >= 0),
  product_cost numeric(12, 2) not null check (product_cost >= 0),
  stock integer not null default 0 check (stock >= 0),
  budget numeric(12, 2) not null default 0 check (budget >= 0),
  objective text not null default '',
  projected_revenue numeric(12, 2) not null default 0,
  projected_profit numeric(12, 2) not null default 0,
  profit_margin_pct numeric(7, 2) not null default 0,
  is_loss boolean not null default false,
  ai_appeal text not null default '',
  ai_risks text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_saved_offers_business_id on public.saved_offers(business_id);
create index if not exists idx_saved_offers_user_id on public.saved_offers(user_id);

drop trigger if exists trg_saved_offers_updated_at on public.saved_offers;
create trigger trg_saved_offers_updated_at
  before update on public.saved_offers
  for each row execute function public.set_updated_at();

-- 9. ai_usage_logs (Server-side per-user AI rate limiting & audit trail)
create table if not exists public.ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_usage_logs_user_created
  on public.ai_usage_logs(user_id, created_at desc);
