# MarketMate AI

AI-powered marketing assistant built for Indian small businesses (cafés, bakeries, boutiques, home sellers, and local stores).

## Features
1. **Business Profile & Product Catalog** — Store business details, `₹` marketing budget, and products with photos stored in a private Supabase Storage bucket (`product-images`).
2. **Photo-to-Marketing AI** — Upload a product photo (or pick from your catalog) and generate editable product descriptions, Instagram captions, Facebook posts, WhatsApp messages, hashtags, target audience, and campaign ideas in **English, Hindi, Kannada, or Urdu**.
3. **7-Day Marketing Autopilot** — Weekly interactive calendar with per-day edit, single-day regeneration, completion tracking, campaign strategy notes, and saved plan library.
4. **Customer Finder** — Structured buyer hypotheses (explicitly labeled as AI-generated hypotheses, not verified customer data) with ready-to-send outreach messages saved per business.
5. **Smart Offer Simulator** — Deterministic revenue, profit, margin, break-even, and loss warnings calculated in TypeScript across Discount, BOGO, Bundle, Free Delivery, and Limited-Time offers, paired with Gemini appeal/risk commentary.
6. **Analytics Dashboard & Marketing Health Score (0–100)** — Manual entry of real campaign figures calculating engagement rate, enquiry conversion, purchase conversion, cost per enquiry, and ROAS with interactive Recharts and transparent score breakdown.
7. **AI Marketing Doctor** — Reads real stored Analytics metrics and returns 3 prioritised, measurable recommendations.
8. **WhatsApp Campaign Assistant** — Converts any campaign, segment pitch, offer, or plan day into a one-click `https://wa.me/...` share link.

## Tech Stack
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, React Router, Recharts, Lucide React
- **Backend & Storage**: Supabase Auth, PostgreSQL (with strict Row Level Security), Private Storage (`product-images`), Deno Edge Functions
- **AI**: Google Gemini API (`gemini-3.5-flash-lite` primary, `gemini-flash-latest` fallback), called **only** from Supabase Edge Functions
- **Deployment**: Vercel (frontend SPA + security headers) + Supabase (database & Edge Functions)

## Project Structure
```text
src/
  components/ui/       Reusable UI primitives (Button, Card, Input, Modal, Toast, StatCard, EmptyState, Skeleton)
  components/layout/   AppShell, Sidebar, TopBar, MobileNav, ProtectedRoute
  config/              Navigation items and app constants
  features/            Module-specific UI & logic (products, analytics, offers, autopilot, dashboard)
  hooks/               Auth, Business, Theme, and Toast context hooks
  lib/                 Supabase client, design/formatting helpers, error extraction, offer/analytics/health maths, validators
  pages/               Landing, Auth, Dashboard, Business Profile, Products, Photo-to-Marketing, Autopilot, Customer Finder, Smart Offers, Analytics, Marketing Doctor, Settings
  services/            Supabase DB/Storage & Edge Function service wrappers
  styles/              Design tokens and global styles
  types/               Database & module TypeScript definitions
supabase/
  migrations/          Ordered PostgreSQL + RLS + Storage SQL migrations (0001–0005)
  functions/           5 Deno Edge Functions + shared JWT auth, CORS, validation, rate limiting, and Gemini client
tests/                 Deterministic unit tests (offer math, analytics/health score, error helpers, validators)
vercel.json            Vercel Vite preset, SPA fallback rewrites, asset cache & security headers
```

---

## Environment Variables

### Frontend (`.env.local` for dev / Vercel Environment Variables for production)
| Variable | Required | Exposure | Description |
| --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | Yes | Public (browser) | Your Supabase Project URL (`https://<project-ref>.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | Yes | Public (browser) | Your Supabase `anon` / `publishable` key (safe in browser; RLS enforces isolation) |

### Supabase Edge Function Secrets (Server-side ONLY)
| Secret | Required | Exposure | Description |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Yes | Server secret only | Google Gemini API key stored via `supabase secrets set` |

> **Security rule:** Never place `GEMINI_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY` in `.env`, `.env.local`, Git, or any `VITE_*` Vercel variable.

---

## Local Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Frontend Environment
Copy `.env.example` to `.env.local` and add your Supabase values:
```bash
cp .env.example .env.local
```

### 3. Run PostgreSQL Migrations & RLS Policies
In **Supabase Dashboard → SQL Editor**, run the migration files in exact order:
1. `supabase/migrations/0001_initial_schema.sql`
2. `supabase/migrations/0002_rls_policies.sql`
3. `supabase/migrations/0003_storage_buckets.sql`
4. `supabase/migrations/0004_customer_segments.sql`
5. `supabase/migrations/0005_campaigns_strategy_fields.sql`

### 4. Set Gemini Secret & Deploy Edge Functions
```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase secrets set GEMINI_API_KEY=your-gemini-api-key

npx supabase functions deploy photo-to-marketing
npx supabase functions deploy generate-autopilot
npx supabase functions deploy customer-segments
npx supabase functions deploy offer-advisor
npx supabase functions deploy marketing-doctor
```

### 5. Run & Verify Locally
```bash
npm run dev       # Start local Vite dev server (http://localhost:5173)
npm run typecheck # Run TypeScript strict check
npm test          # Run unit tests (offer math, analytics & health score, errors, validators)
npm run build     # Build production bundle into dist/
```

---

## Vercel Deployment Guide

### Step 1: Push Code to GitHub
Ensure `.env.local` is untracked (ignored by `.gitignore`), then commit and push to your GitHub repository.

### Step 2: Import Project in Vercel
1. Open [vercel.com](https://vercel.com) → **Add New… → Project** and import your GitHub repository.
2. Confirm build settings (auto-detected via `vercel.json`):
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Open **Environment Variables** and add both variables for **Production** and **Preview**:
   - `VITE_SUPABASE_URL` = `https://YOUR_PROJECT_REF.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = `your-supabase-anon-key`
4. Click **Deploy** and note your production URL (e.g., `https://marketmate-ai.vercel.app`).

### Step 3: Configure Production Supabase Auth Redirect URLs
In **Supabase Dashboard → Authentication → URL Configuration**:
1. Set **Site URL** to your production Vercel URL:
   - `https://your-app.vercel.app`
2. Add the following entries to **Redirect URLs**:
   - `https://your-app.vercel.app/**`
   - `https://your-app.vercel.app/auth`
   - `https://your-app.vercel.app/login`
   - `https://your-app-*.vercel.app/**` *(optional: allows Vercel preview deployments)*
   - `http://localhost:5173/**` *(keeps local development working)*
3. Click **Save**.

---

## Post-Deployment Verification Checklist
- [ ] **SPA Routing**: Open `https://your-app.vercel.app/login` and `https://your-app.vercel.app/app/dashboard` directly and refresh — confirm no 404 from Vercel.
- [ ] **Auth & Email Redirect**: Register a new account, click the email verification link, and confirm it lands back on your Vercel URL and unlocks `/app/business`.
- [ ] **Cross-User RLS**: Sign in with a second account and verify neither account can read or modify the other user's business profile, products, plans, metrics, or private storage images.
- [ ] **Business Profile & Private Images**: Save a business profile, upload a product photo (`JPEG`/`PNG`/`WebP` <= 5MB), refresh the page, and confirm data and signed image previews load.
- [ ] **Gemini AI Features**: Test Photo-to-Marketing AI (English/Hindi/Kannada/Urdu), 7-Day Autopilot, Customer Finder, Smart Offer explanation, and AI Marketing Doctor, verifying no secrets appear in DevTools Network/Sources.
- [ ] **WhatsApp Share & Mobile UI**: Click a `Share on WhatsApp` (`wa.me`) link and check responsive layout on a `375px` mobile viewport.
