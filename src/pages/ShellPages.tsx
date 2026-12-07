import { useState } from 'react';
import { Sparkles, CheckCircle2, ArrowUpRight, Store } from 'lucide-react';
import { PageHeader } from '@/components/layout';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  SkeletonCard,
  StatCard,
  Tabs,
} from '@/components/ui';
import { useToast } from '@/hooks/useToast';

interface ModulePreviewProps {
  title: string;
  description: string;
  phaseNote: string;
}

export function DashboardPreviewPage() {
  const { toast } = useToast();
  const [showSkeletons, setShowSkeletons] = useState(false);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Your MarketMate AI command center — ready for real business, product, and campaign data."
        badge={<Badge variant="brand">Phase 1 Shell</Badge>}
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              pill
              onClick={() => setShowSkeletons((s) => !s)}
            >
              {showSkeletons ? 'Hide Skeletons' : 'Preview Skeletons'}
            </Button>
            <Button
              size="sm"
              pill
              leftIcon={<Sparkles className="h-3.5 w-3.5" />}
              onClick={() =>
                toast({
                  variant: 'success',
                  title: 'Design system & toast verified',
                  description: 'Dark/light tokens, sidebar collapse, and mobile nav are active.',
                })
              }
            >
              Test Toast
            </Button>
          </>
        }
      />

      {showSkeletons ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Marketing Health Score"
            value="— / 100"
            icon={<CheckCircle2 className="h-4 w-4" />}
            iconTone="brand"
            subtitle="Calculated from live activity"
          />
          <StatCard
            label="Catalog Products"
            value="0"
            icon={<Store className="h-4 w-4" />}
            iconTone="info"
            subtitle="Add products in Phase 2"
          />
          <StatCard
            label="Saved AI Campaigns"
            value="0"
            icon={<Sparkles className="h-4 w-4" />}
            iconTone="ai"
            subtitle="Generated via Gemini"
          />
          <StatCard
            label="Tracked Revenue"
            value="₹0"
            icon={<ArrowUpRight className="h-4 w-4" />}
            iconTone="emerald"
            subtitle="From entered metrics only"
          />
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        <Card glow className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Complete Your Business Setup</CardTitle>
              <p className="mt-1 text-xs text-ink-secondary">
                No mock statistics are shown here. Real metrics, health score, and Recharts graphs
                populate automatically once Supabase &amp; Gemini modules are connected in Phases 2–5.
              </p>
            </div>
            <Badge variant="success">Zero Mock Data</Badge>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={<Store className="h-5 w-5" />}
              title="Ready for Phase 2: Database, Auth & Business Profile"
              description="Once you type continue, we will create the Supabase SQL migrations, RLS policies, private image bucket, Auth session flow, and Business Profile + Product Catalog CRUD."
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>UI System Checklist</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs text-ink-secondary">
            <p className="flex items-center justify-between">
              <span>Dark obsidian default + Light toggle</span>
              <Badge variant="success">Ready</Badge>
            </p>
            <p className="flex items-center justify-between">
              <span>Tokenized Tailwind + tokens.css</span>
              <Badge variant="success">Ready</Badge>
            </p>
            <p className="flex items-center justify-between">
              <span>Collapsible desktop sidebar</span>
              <Badge variant="success">Ready</Badge>
            </p>
            <p className="flex items-center justify-between">
              <span>Mobile bottom bar &amp; drawer</span>
              <Badge variant="success">Ready</Badge>
            </p>
            <p className="flex items-center justify-between">
              <span>All 10 authenticated routes</span>
              <Badge variant="success">Ready</Badge>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function ModuleShellPage({ title, description, phaseNote }: ModulePreviewProps) {
  const [tab, setTab] = useState('overview');

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        badge={<Badge variant="default">{phaseNote}</Badge>}
      />

      <Tabs
        activeId={tab}
        onChange={setTab}
        items={[
          { id: 'overview', label: 'Workspace' },
          { id: 'history', label: 'Saved Items' },
        ]}
      />

      <EmptyState
        icon={<Sparkles className="h-5 w-5" />}
        title={`${title} module scaffolded`}
        description={`${description} Full database persistence and real API integration for this module will be implemented in ${phaseNote}.`}
      />
    </div>
  );
}
