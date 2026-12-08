import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  BarChart3,
  CalendarDays,
  Camera,
  MessageCircle,
  Moon,
  Sparkles,
  Stethoscope,
  Sun,
  Tag,
  Users,
} from 'lucide-react';
import { BrandLogo } from '@/components/layout';
import { Badge, Button, Card } from '@/components/ui';
import { useTheme } from '@/hooks/useTheme';

const FEATURES = [
  {
    icon: Camera,
    title: 'Photo-to-Marketing AI',
    description:
      'Snap a product photo and get tailored Instagram, Facebook, and WhatsApp copy in English, Hindi, Kannada, or Urdu.',
    tag: 'Signature',
  },
  {
    icon: CalendarDays,
    title: '7-Day Marketing Autopilot',
    description:
      'A full week of daily themes, captions, visual ideas, CTAs, and hashtags — editable and regenerable day by day.',
    tag: 'Planner',
  },
  {
    icon: Users,
    title: 'AI Customer Finder',
    description:
      'Discover structured buyer hypotheses with age ranges, motivations, concerns, and best local channels.',
    tag: 'Hypotheses',
  },
  {
    icon: Tag,
    title: 'Smart Offer Simulator',
    description:
      'Compare discounts, BOGO, bundles, and free delivery using real margin math before you ever risk a loss.',
    tag: 'Margin Safe',
  },
  {
    icon: BarChart3,
    title: 'Real Campaign Analytics',
    description:
      'Track impressions, enquiries, purchases, spend, and ROAS in ₹ with interactive Recharts visualizations.',
    tag: 'Analytics',
  },
  {
    icon: Stethoscope,
    title: 'AI Marketing Doctor',
    description:
      'Diagnoses your actual campaign metrics and prescribes 3 prioritised fixes with measurable targets.',
    tag: 'Diagnostics',
  },
];

const FLOW_STEPS = [
  { label: 'Business Profile', path: '/app/business' },
  { label: 'Product Upload', path: '/app/products' },
  { label: 'Photo-to-Marketing AI', path: '/app/photo-ai' },
  { label: 'Customer Finder', path: '/app/customers' },
  { label: '7-Day Autopilot', path: '/app/autopilot' },
  { label: 'Smart Offers', path: '/app/offers' },
  { label: 'Analytics', path: '/app/analytics' },
  { label: 'Marketing Doctor', path: '/app/doctor' },
] as const;

function scrollToSection(sectionId: string) {
  const el = document.getElementById(sectionId);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

export function LandingPage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen overflow-x-hidden bg-surface-canvas text-ink-primary bg-aurora">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-line-subtle bg-surface-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
          <Link to="/" className="shrink-0 rounded-md">
            <BrandLogo className="[&_span:last-child]:hidden sm:[&_span:last-child]:block" />
          </Link>

          <nav className="hidden items-center gap-7 text-xs font-medium text-slate-600 dark:text-slate-300 md:flex">
            <button
              type="button"
              onClick={() => scrollToSection('workflow')}
              className="transition-colors hover:text-ink-primary"
            >
              Workflow
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="transition-colors hover:text-ink-primary"
            >
              Features
            </button>
            <Link to="/app/dashboard" className="transition-colors hover:text-ink-primary">
              Preview App
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line-subtle bg-surface-card text-ink-secondary transition-colors hover:border-line-strong hover:text-ink-primary sm:h-9 sm:w-9"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link to="/login">
              <Button variant="secondary" size="sm" pill className="px-3 sm:px-3.5">
                Log in
              </Button>
            </Link>
            <Link to="/register">
              <Button
                variant="primary"
                size="sm"
                pill
                className="px-3 sm:px-3.5"
                rightIcon={<ArrowRight className="hidden h-3.5 w-3.5 sm:inline" />}
              >
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section — tuned so workflow card peeks above the fold on 1366x768 */}
      <section className="mx-auto max-w-6xl px-4 pb-12 pt-8 text-center sm:px-6 sm:pb-14 sm:pt-10">
        <Badge
          variant="brand"
          className="mb-4 border-brand-600/25 bg-brand-500/10 px-3 py-1 text-brand-600 dark:border-line-brand dark:bg-brand-500/15 dark:text-brand-300"
        >
          <Sparkles className="h-3 w-3 shrink-0" />
          <span>Built for Indian Cafés, Boutiques, Bakers &amp; Local Sellers</span>
        </Badge>

        <h1 className="mx-auto max-w-3xl text-3xl font-bold leading-[1.12] tracking-tight text-ink-primary sm:text-5xl lg:text-[52px]">
          Turn every product photo into{' '}
          <span className="font-serif font-normal italic text-brand-600 dark:text-brand-400">
            consistent
          </span>{' '}
          local growth.
        </h1>

        {/* High-contrast WCAG AA subtext in both dark and light mode */}
        <p className="mx-auto mt-3.5 max-w-2xl text-sm leading-relaxed text-slate-700 dark:text-slate-300 sm:text-base">
          MarketMate AI brings product photography copy, multilingual captions, 7-day campaign plans,
          loss-checked promotional offers, and WhatsApp sharing into one calm workspace.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link to="/register">
            <Button size="lg" pill rightIcon={<ArrowRight className="h-4 w-4" />}>
              Launch Your Workspace
            </Button>
          </Link>
          <Button
            variant="secondary"
            size="lg"
            pill
            rightIcon={<ArrowDown className="h-4 w-4" />}
            onClick={() => scrollToSection('workflow')}
          >
            See How It Works
          </Button>
        </div>

        {/* End-to-End Marketing Flow Card (partly visible above fold at 1366x768) */}
        <div id="workflow" className="mt-8 scroll-mt-20 sm:mt-9">
          <Card glow padding="lg" className="mx-auto max-w-5xl text-left">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-subtle pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                  End-to-End Marketing Flow
                </p>
                <h2 className="mt-0.5 text-lg font-semibold text-ink-primary">
                  From shop setup to diagnosed ROAS
                </h2>
              </div>
              <Badge variant="success">
                <MessageCircle className="h-3 w-3" />
                One-click WhatsApp Ready
              </Badge>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {FLOW_STEPS.map((step, index) => (
                <Link
                  key={step.path}
                  to={step.path}
                  aria-label={`Open ${step.label}`}
                  className="group block cursor-pointer rounded-md border border-line-subtle bg-surface-elevated/80 p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-500/70 hover:bg-surface-elevated hover:shadow-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="tabular-nums text-[11px] font-semibold text-brand-600 dark:text-brand-400">
                      0{index + 1}
                    </span>
                    <ArrowRight
                      className="h-3.5 w-3.5 text-ink-muted transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-brand-600 dark:group-hover:text-brand-400"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-1 text-xs font-medium text-ink-primary">{step.label}</p>
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </section>

      {/* Bento Feature Grid */}
      <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-20 sm:px-6">
        <div className="mb-10 text-center">
          <Badge variant="default" className="mb-3">
            Everything Inside MarketMate AI
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
            Designed for real small-business workflows
          </h2>
          <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
            Zero vanity numbers. Deterministic profit math paired with server-side Gemini intelligence.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <Card key={feat.title} interactive padding="lg" className="flex flex-col justify-between">
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full border border-brand-600/25 bg-brand-500/10 text-brand-600 dark:border-line-brand dark:bg-brand-500/12 dark:text-brand-400">
                      <Icon className="h-5 w-5" />
                    </span>
                    <Badge variant="default">{feat.tag}</Badge>
                  </div>
                  <h3 className="text-base font-semibold text-ink-primary">{feat.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {feat.description}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-line-subtle py-8 text-center text-xs text-slate-600 dark:text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6">
          <BrandLogo />
          <p>MarketMate AI · Built for Indian small businesses</p>
        </div>
      </footer>
    </div>
  );
}
