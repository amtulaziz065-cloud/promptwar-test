import { Link } from 'react-router-dom';
import {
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
  'Business Profile',
  'Product Upload',
  'Photo-to-Marketing AI',
  'Customer Finder',
  '7-Day Autopilot',
  'Smart Offers',
  'Analytics',
  'Marketing Doctor',
];

export function LandingPage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-surface-canvas text-ink-primary bg-aurora">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-line-subtle bg-surface-canvas/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="rounded-md">
            <BrandLogo />
          </Link>

          <nav className="hidden items-center gap-7 text-xs font-medium text-ink-secondary md:flex">
            <a href="#workflow" className="transition-colors hover:text-ink-primary">
              Workflow
            </a>
            <a href="#features" className="transition-colors hover:text-ink-primary">
              Features
            </a>
            <Link to="/app/dashboard" className="transition-colors hover:text-ink-primary">
              Preview App
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line-subtle bg-surface-card text-ink-secondary transition-colors hover:border-line-strong hover:text-ink-primary"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link to="/auth">
              <Button variant="secondary" size="sm" pill>
                Log in
              </Button>
            </Link>
            <Link to="/auth?mode=register">
              <Button variant="primary" size="sm" pill rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-16 text-center sm:px-6 sm:pt-24">
        <Badge variant="brand" className="mb-5 px-3 py-1">
          <Sparkles className="h-3 w-3" />
          Built for Indian Cafés, Boutiques, Bakers &amp; Local Sellers
        </Badge>

        <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight text-ink-primary sm:text-5xl lg:text-6xl">
          Turn every product photo into{' '}
          <span className="font-serif italic font-normal text-brand-400">consistent</span> local growth.
        </h1>

        <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-ink-secondary sm:text-base">
          MarketMate AI brings product photography copy, multilingual captions, 7-day campaign plans,
          loss-checked promotional offers, and WhatsApp sharing into one calm workspace.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link to="/auth?mode=register">
            <Button size="lg" pill rightIcon={<ArrowRight className="h-4 w-4" />}>
              Launch Your Workspace
            </Button>
          </Link>
          <Link to="/app/dashboard">
            <Button variant="secondary" size="lg" pill>
              Explore UI Shell
            </Button>
          </Link>
        </div>

        {/* Architectural Workspace Preview (Pasar Marketing inspired) */}
        <div id="workflow" className="mt-14">
          <Card glow padding="lg" className="mx-auto max-w-5xl text-left">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-subtle pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-400">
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

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {FLOW_STEPS.map((step, index) => (
                <div
                  key={step}
                  className="rounded-md border border-line-subtle bg-surface-elevated/70 p-3 transition-colors hover:border-line-brand"
                >
                  <span className="tabular-nums text-[11px] font-semibold text-brand-400">
                    0{index + 1}
                  </span>
                  <p className="mt-1 text-xs font-medium text-ink-primary">{step}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </section>

      {/* Bento Feature Grid */}
      <section id="features" className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <div className="mb-10 text-center">
          <Badge variant="default" className="mb-3">
            Everything Inside MarketMate AI
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
            Designed for real small-business workflows
          </h2>
          <p className="mt-2 text-sm text-ink-secondary">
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
                    <span className="flex h-10 w-10 items-center justify-center rounded-full border border-line-brand bg-brand-500/12 text-brand-400">
                      <Icon className="h-5 w-5" />
                    </span>
                    <Badge variant="default">{feat.tag}</Badge>
                  </div>
                  <h3 className="text-base font-semibold text-ink-primary">{feat.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                    {feat.description}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-line-subtle py-8 text-center text-xs text-ink-muted">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6">
          <BrandLogo />
          <p>MarketMate AI · Built for Indian small businesses</p>
        </div>
      </footer>
    </div>
  );
}
