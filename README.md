# MarketMate AI

AI-powered marketing assistant built for Indian small businesses (cafés, bakeries, boutiques, home sellers, and local stores).

## Features
1. **Business Profile & Product Catalog** — Store business details, `₹` marketing budget, and products with photos stored in a private Supabase Storage bucket (`product-images`).
2. **Photo-to-Marketing AI** — Upload a product photo (or pick from your catalog) and generate editable product descriptions, Instagram captions, Facebook posts, WhatsApp messages, hashtags, target audience, and campaign ideas in **English, Hindi, Kannada, or Urdu**.
3. **7-Day Marketing Autopilot** — Weekly interactive calendar with per-day edit, single-day regeneration, completion tracking, and saved plan library.
4. **Customer Finder** — Structured buyer hypotheses (explicitly labeled as AI-generated hypotheses, not verified customer data) with ready-to-send outreach messages.
5. **Smart Offer Simulator** — Deterministic revenue, profit, margin, break-even, and loss warnings across Discount, BOGO, Bundle, Free Delivery, and Limited-Time offers, paired with Gemini appeal/risk commentary.
6. **Analytics Dashboard & Marketing Health Score (0–100)** — Manual entry of real campaign figures calculating engagement rate, enquiry conversion, purchase conversion, cost per enquiry, and ROAS with interactive Recharts.
7. **AI Marketing Doctor** — Diagnoses real Analytics metrics and returns 3 prioritised, measurable recommendations.
8. **WhatsApp Campaign Assistant** — Converts any campaign, segment pitch, offer, or plan day into a one-click `https://wa.me/...` share link.

## Tech Stack
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, React Router, Recharts, Lucide React
- **Backend & Storage**: Supabase Auth, PostgreSQL (with strict Row Level Security), Private Storage (`product-images`), Deno Edge Functions
- **AI**: Google Gemini API (`gemini-3.5-flash-lite`), called **only** from Supabase Edge Functions
- **Deployment**: Vercel (frontend) + Supabase (database & Edge Functions)

---

## Setup Guide

### 1. Clone & Install
```bash
npm install
```

### 2. Create Supabase Project & Environment File
1. Create a project at [supabase.com](https://supabase.com).
2. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
3. Fill in your frontend public variables in `.env.local`:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```
   > **Security rule:** Never place `GEMINI_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` or any `VITE_*` variable.

### 3. Run PostgreSQL Migrations & RLS Policies
In your Supabase Dashboard → **SQL Editor**, run the migration files in exact order:
1. `supabase/migrations/0001_initial_schema.sql`
2. `supabase/migrations/0002_rls_policies.sql`
3. `supabase/migrations/0003_storage_buckets.sql`
4. `supabase/migrations/0004_customer_segments.sql`
5. `supabase/migrations/0005_campaigns_strategy_fields.sql`

### 4. Set Gemini Secret & Deploy Edge Functions
Install the [Supabase CLI](https://supabase.com/docs/guides/cli), authenticate, link your project, set `GEMINI_API_KEY` as a server-side secret, and deploy all 5 Edge Functions:
```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase secrets set GEMINI_API_KEY=your-gemini-api-key

supabase functions deploy photo-to-marketing
supabase functions deploy generate-autopilot
supabase functions deploy customer-segments
supabase functions deploy offer-advisor
supabase functions deploy marketing-doctor
```

### 5. Run Locally
```bash
npm run dev
```

### 6. Build Check
```bash
npm run typecheck
npm run build
```

---

## Vercel Deployment
1. Push your repository to GitHub.
2. Import the repository in [vercel.com](https://vercel.com) (Framework Preset: **Vite**).
3. Add environment variables in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Deploy. [vercel.json](vercel.json) handles client-side SPA routing rewrites.
5. In Supabase Dashboard → **Authentication → URL Configuration**, add your production Vercel URL to **Site URL** and **Redirect URLs**.
