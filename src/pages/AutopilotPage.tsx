import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookmarkCheck,
  CalendarDays,
  CheckCircle2,
  Circle,
  Copy,
  ListChecks,
  MessageCircle,
  Pencil,
  RefreshCw,
  Sparkles,
  Store,
  Trash2,
} from 'lucide-react';
import { PageHeader } from '@/components/layout';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Modal,
  Select,
  SkeletonCard,
  Tabs,
  Textarea,
} from '@/components/ui';
import { CampaignStrategiesPanel } from '@/features/autopilot/CampaignStrategiesPanel';
import { WhatsAppShareModal } from '@/features/whatsapp-assistant/WhatsAppShareModal';
import { useAuth } from '@/hooks/useAuth';
import { useBusiness } from '@/hooks/useBusiness';
import { useToast } from '@/hooks/useToast';
import { cn } from '@/lib/cn';
import { formatDate, formatINR } from '@/lib/formatters';
import { generateAutopilotFull, regenerateAutopilotDay } from '@/services/aiService';
import {
  deleteMarketingPlan,
  fetchMarketingPlans,
  saveMarketingPlan,
  updateMarketingPlan,
} from '@/services/autopilotService';
import { fetchProducts } from '@/services/productService';
import type { SupportedLanguage } from '@/types/ai';
import type { AutopilotDay, MarketingPlan, Product } from '@/types/database';

const LANGUAGE_OPTIONS = [
  { value: 'English', label: 'English' },
  { value: 'Hindi', label: 'Hindi (हिन्दी)' },
  { value: 'Kannada', label: 'Kannada (ಕನ್ನಡ)' },
  { value: 'Urdu', label: 'Urdu (اردو)' },
];

export function AutopilotPage() {
  const { user } = useAuth();
  const { business, loading: businessLoading } = useBusiness();
  const { toast } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [savedPlans, setSavedPlans] = useState<MarketingPlan[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(false);

  // Plan builder state
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  const [title, setTitle] = useState('Weekly Growth Sprint');
  const [goal, setGoal] = useState('Increase local WhatsApp orders and weekend footfall');
  const [language, setLanguage] = useState<SupportedLanguage>('English');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [days, setDays] = useState<AutopilotDay[]>([]);

  const [generating, setGenerating] = useState(false);
  const [regeneratingDay, setRegeneratingDay] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'calendar' | 'strategies'>('calendar');

  // Edit day modal
  const [editingDay, setEditingDay] = useState<AutopilotDay | null>(null);
  // WhatsApp share modal
  const [waMessage, setWaMessage] = useState('');
  const [waTitle, setWaTitle] = useState('');
  const [waOpen, setWaOpen] = useState(false);

  const initializedBusinessRef = useRef<string | null>(null);

  const loadData = useCallback(async () => {
    if (!business) return;
    setLoadingPlans(true);
    try {
      const [prodList, planList] = await Promise.all([
        fetchProducts(business.id),
        fetchMarketingPlans(business.id),
      ]);
      setProducts(prodList);
      setSavedPlans(planList);
      if (initializedBusinessRef.current !== business.id) {
        initializedBusinessRef.current = business.id;
        if (planList.length > 0) {
          const latest = planList[0];
          setActivePlanId(latest.id);
          setTitle(latest.title);
          setGoal(latest.goal);
          setLanguage((latest.language as SupportedLanguage) || 'English');
          setSelectedProductId(latest.product_id || '');
          setDays(Array.isArray(latest.days) ? latest.days : []);
        }
      }
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Failed to load plans',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setLoadingPlans(false);
    }
  }, [business, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedProduct = products.find((p) => p.id === selectedProductId) ?? null;

  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!business) return;
    if (goal.trim().length < 3) {
      toast({ variant: 'warning', title: 'Enter a campaign goal' });
      return;
    }

    setGenerating(true);
    try {
      const res = await generateAutopilotFull({
        goal: goal.trim(),
        language,
        business: {
          name: business.name,
          category: business.category,
          location: business.location,
          description: business.description,
          target_audience: business.target_audience,
        },
        product: selectedProduct ? { name: selectedProduct.name, price: selectedProduct.price } : null,
      });

      setActivePlanId(null);
      setDays(res.days);
      toast({ variant: 'success', title: '7-day marketing plan generated' });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Generation failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleRegenerateSingleDay = async (dayNumber: number) => {
    if (!business) return;
    setRegeneratingDay(dayNumber);
    try {
      const otherThemes = days.filter((d) => d.day !== dayNumber).map((d) => d.theme);
      const res = await regenerateAutopilotDay({
        goal: goal.trim() || 'Weekly local promotion',
        language,
        dayNumber,
        otherThemes,
        business: {
          name: business.name,
          category: business.category,
          location: business.location,
          description: business.description,
          target_audience: business.target_audience,
        },
        product: selectedProduct ? { name: selectedProduct.name, price: selectedProduct.price } : null,
      });

      const updatedDays = days.map((d) =>
        d.day === dayNumber ? { ...res.day, completed: d.completed } : d
      );
      setDays(updatedDays);

      if (activePlanId && user) {
        await updateMarketingPlan(user.id, activePlanId, { days: updatedDays });
      }
      toast({ variant: 'success', title: `Day ${dayNumber} regenerated` });
    } catch (err) {
      toast({
        variant: 'error',
        title: `Could not regenerate Day ${dayNumber}`,
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setRegeneratingDay(null);
    }
  };

  const handleToggleComplete = async (dayNumber: number) => {
    const updatedDays = days.map((d) =>
      d.day === dayNumber ? { ...d, completed: !d.completed } : d
    );
    setDays(updatedDays);

    if (activePlanId && user) {
      try {
        await updateMarketingPlan(user.id, activePlanId, { days: updatedDays });
      } catch (err) {
        toast({
          variant: 'error',
          title: 'Could not sync completion status',
          description: err instanceof Error ? err.message : 'Please save plan manually.',
        });
      }
    }
  };

  const handleSavePlan = async () => {
    if (!user || !business || days.length === 0) return;
    setSaving(true);
    try {
      if (activePlanId) {
        const updated = await updateMarketingPlan(user.id, activePlanId, {
          title: title.trim() || 'Weekly Plan',
          goal,
          days,
        });
        setSavedPlans((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        toast({ variant: 'success', title: 'Plan updated' });
      } else {
        const created = await saveMarketingPlan(user.id, business.id, {
          product_id: selectedProductId || null,
          title: title.trim() || 'Weekly Plan',
          goal,
          language,
          days,
        });
        setActivePlanId(created.id);
        setSavedPlans((prev) => [created, ...prev]);
        toast({ variant: 'success', title: '7-day plan saved' });
      }
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Save failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePlan = async (planId: string) => {
    if (!user) return;
    try {
      await deleteMarketingPlan(user.id, planId);
      setSavedPlans((prev) => prev.filter((p) => p.id !== planId));
      if (activePlanId === planId) {
        setActivePlanId(null);
        setDays([]);
      }
      toast({ variant: 'success', title: 'Plan deleted' });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleCopyDay = async (d: AutopilotDay) => {
    const text = `${d.theme}\n\n${d.caption}\n\nCTA: ${d.cta}\n\n${d.hashtags.join(' ')}`;
    try {
      await navigator.clipboard.writeText(text);
      toast({ variant: 'success', title: `Day ${d.day} copied` });
    } catch {
      toast({ variant: 'error', title: 'Clipboard permission denied' });
    }
  };

  const completedCount = days.filter((d) => d.completed).length;

  if (businessLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (!business) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Marketing Autopilot"
          description="Generate and track a 7-day social and WhatsApp content calendar."
        />
        <EmptyState
          icon={<Store className="h-5 w-5" />}
          title="Set up your Business Profile first"
          description="Your business profile powers the themes, locations, and CTAs across your 7-day plan."
          action={
            <Link to="/app/business">
              <Button pill>Create Business Profile</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Marketing Autopilot"
        description="Build campaign strategies with status tracking and a 7-day social & WhatsApp calendar."
        badge={<Badge variant="brand">AI Planner</Badge>}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <Tabs
              activeId={activeTab}
              onChange={(id) => setActiveTab(id as 'calendar' | 'strategies')}
              items={[
                { id: 'calendar', label: '7-Day Calendar', icon: <CalendarDays className="h-3.5 w-3.5" /> },
                { id: 'strategies', label: 'Campaign Strategies', icon: <ListChecks className="h-3.5 w-3.5" /> },
              ]}
            />
            {activeTab === 'calendar' && days.length > 0 && (
              <Button
                pill
                isLoading={saving}
                leftIcon={<BookmarkCheck className="h-4 w-4" />}
                onClick={handleSavePlan}
              >
                {activePlanId ? 'Save Changes' : 'Save 7-Day Plan'}
              </Button>
            )}
          </div>
        }
      />

      {activeTab === 'strategies' ? (
        <CampaignStrategiesPanel
          business={business}
          products={products}
          language={language}
          onOpenWhatsApp={(titleText, msgText) => {
            setWaTitle(titleText);
            setWaMessage(msgText);
            setWaOpen(true);
          }}
        />
      ) : (
        <>
      {/* Generator Controls */}
      <Card glow padding="lg">
        <form onSubmit={handleGeneratePlan} className="grid gap-4 md:grid-cols-12 md:items-end">
          <div className="md:col-span-3">
            <Input
              label="Plan Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Diwali Gift Box Week"
            />
          </div>
          <div className="md:col-span-4">
            <Input
              label="Campaign Goal *"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="e.g. Promote weekend combos & WhatsApp orders"
            />
          </div>
          <div className="md:col-span-2">
            <Select
              label="Language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              options={LANGUAGE_OPTIONS}
            />
          </div>
          <div className="md:col-span-3">
            <Select
              label="Featured Product (optional)"
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              options={[
                { value: '', label: 'General Store Catalog' },
                ...products.map((p) => ({
                  value: p.id,
                  label: `${p.name} (${formatINR(p.price)})`,
                })),
              ]}
            />
          </div>
          <div className="md:col-span-12 flex flex-wrap items-center justify-between gap-3 pt-1">
            {days.length > 0 ? (
              <div className="flex items-center gap-3 text-xs text-ink-secondary">
                <span className="tabular-nums font-semibold text-brand-400">
                  {completedCount} / {days.length} days completed
                </span>
                <div className="h-2 w-32 overflow-hidden rounded-full bg-surface-elevated">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-brand-400 transition-all"
                    style={{ width: `${(completedCount / Math.max(days.length, 1)) * 100}%` }}
                  />
                </div>
              </div>
            ) : (
              <span className="text-xs text-ink-muted">
                Generates 7 tailored posts across Instagram, WhatsApp &amp; Facebook.
              </span>
            )}
            <Button
              type="submit"
              pill
              isLoading={generating}
              leftIcon={<Sparkles className="h-4 w-4" />}
            >
              {days.length > 0 ? 'Generate New 7-Day Plan' : 'Generate 7-Day Plan'}
            </Button>
          </div>
        </form>
      </Card>

      {/* Saved Plans Selector */}
      {savedPlans.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-ink-muted">Saved plans:</span>
          {savedPlans.map((plan) => (
            <div
              key={plan.id}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors',
                activePlanId === plan.id
                  ? 'border-line-brand bg-brand-500/15 text-ink-primary'
                  : 'border-line-subtle bg-surface-card text-ink-secondary hover:border-line-strong'
              )}
            >
              <button
                type="button"
                onClick={() => {
                  setActivePlanId(plan.id);
                  setTitle(plan.title);
                  setGoal(plan.goal);
                  setLanguage((plan.language as SupportedLanguage) || 'English');
                  setSelectedProductId(plan.product_id || '');
                  setDays(Array.isArray(plan.days) ? plan.days : []);
                }}
                className="font-medium"
              >
                {plan.title} ({formatDate(plan.created_at)})
              </button>
              <button
                type="button"
                aria-label={`Delete ${plan.title}`}
                onClick={() => handleDeletePlan(plan.id)}
                className="rounded-full p-0.5 text-ink-muted hover:text-status-danger"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 7-Day Calendar Grid */}
      {generating || loadingPlans ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <SkeletonCard lines={5} />
          <SkeletonCard lines={5} />
          <SkeletonCard lines={5} />
        </div>
      ) : days.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="h-5 w-5" />}
          title="No 7-day plan generated yet"
          description="Set your weekly goal above and click Generate 7-Day Plan to build your interactive calendar."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {days.map((dayItem) => (
            <Card
              key={dayItem.day}
              interactive
              className={cn(
                'flex flex-col justify-between',
                dayItem.completed && 'border-status-success/40 bg-status-success-soft/20'
              )}
            >
              <div>
                <CardHeader className="mb-3">
                  <div className="flex items-center gap-2">
                    <Badge variant={dayItem.completed ? 'success' : 'brand'}>
                      Day {dayItem.day}
                    </Badge>
                    <Badge>{dayItem.platform}</Badge>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleComplete(dayItem.day)}
                    aria-label={dayItem.completed ? 'Mark incomplete' : 'Mark complete'}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium transition-colors',
                      dayItem.completed
                        ? 'bg-status-success-soft text-status-success'
                        : 'text-ink-muted hover:bg-surface-elevated hover:text-ink-primary'
                    )}
                  >
                    {dayItem.completed ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Done
                      </>
                    ) : (
                      <>
                        <Circle className="h-3.5 w-3.5" />
                        Mark done
                      </>
                    )}
                  </button>
                </CardHeader>

                <CardTitle className="text-sm">{dayItem.theme}</CardTitle>
                <CardDescription className="mt-2 whitespace-pre-line text-xs text-ink-secondary">
                  {dayItem.caption}
                </CardDescription>

                <div className="mt-3 space-y-1.5 rounded-md border border-line-subtle bg-surface-elevated/70 p-3 text-[11px]">
                  <p>
                    <span className="font-semibold text-ink-primary">Visual idea: </span>
                    <span className="text-ink-secondary">{dayItem.visual_idea}</span>
                  </p>
                  <p>
                    <span className="font-semibold text-ink-primary">CTA: </span>
                    <span className="text-brand-400">{dayItem.cta}</span>
                  </p>
                </div>

                {dayItem.hashtags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {dayItem.hashtags.slice(0, 6).map((tag, i) => (
                      <span key={`${tag}-${i}`} className="text-[11px] text-brand-400">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <CardContent className="mt-4 flex flex-wrap items-center justify-between gap-1.5 border-t border-line-subtle pt-3">
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditingDay(dayItem)}
                    leftIcon={<Pencil className="h-3.5 w-3.5" />}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    isLoading={regeneratingDay === dayItem.day}
                    onClick={() => handleRegenerateSingleDay(dayItem.day)}
                    leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                  >
                    Redo
                  </Button>
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCopyDay(dayItem)}
                    aria-label={`Copy Day ${dayItem.day}`}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ai"
                    size="sm"
                    pill
                    leftIcon={<MessageCircle className="h-3.5 w-3.5" />}
                    onClick={() => {
                      setWaTitle(`Day ${dayItem.day}: ${dayItem.theme}`);
                      setWaMessage(`${dayItem.caption}\n\n${dayItem.cta}`);
                      setWaOpen(true);
                    }}
                  >
                    wa.me
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
        </>
      )}

      {/* Edit Day Modal */}
      <Modal
        open={Boolean(editingDay)}
        onClose={() => setEditingDay(null)}
        title={editingDay ? `Edit Day ${editingDay.day}` : 'Edit Day'}
        footer={
          <>
            <Button variant="secondary" pill onClick={() => setEditingDay(null)}>
              Cancel
            </Button>
            <Button
              pill
              onClick={async () => {
                if (!editingDay) return;
                const updated = days.map((d) => (d.day === editingDay.day ? editingDay : d));
                setDays(updated);
                try {
                  if (activePlanId && user) {
                    await updateMarketingPlan(user.id, activePlanId, { days: updated });
                  }
                  setEditingDay(null);
                  toast({ variant: 'success', title: `Day ${editingDay.day} updated` });
                } catch (err) {
                  toast({
                    variant: 'error',
                    title: 'Could not sync day edit',
                    description: err instanceof Error ? err.message : 'Please try saving the plan manually.',
                  });
                }
              }}
            >
              Save Day
            </Button>
          </>
        }
      >
        {editingDay && (
          <div className="space-y-3.5">
            <Input
              label="Theme"
              value={editingDay.theme}
              onChange={(e) => setEditingDay({ ...editingDay, theme: e.target.value })}
            />
            <Select
              label="Platform"
              value={editingDay.platform}
              onChange={(e) => setEditingDay({ ...editingDay, platform: e.target.value })}
              options={[
                { value: 'Instagram', label: 'Instagram' },
                { value: 'WhatsApp', label: 'WhatsApp' },
                { value: 'Facebook', label: 'Facebook' },
              ]}
            />
            <Textarea
              label="Caption"
              rows={4}
              value={editingDay.caption}
              onChange={(e) => setEditingDay({ ...editingDay, caption: e.target.value })}
            />
            <Textarea
              label="Visual Idea"
              rows={2}
              value={editingDay.visual_idea}
              onChange={(e) => setEditingDay({ ...editingDay, visual_idea: e.target.value })}
            />
            <Input
              label="Call to Action (CTA)"
              value={editingDay.cta}
              onChange={(e) => setEditingDay({ ...editingDay, cta: e.target.value })}
            />
            <Input
              label="Hashtags (space separated)"
              value={editingDay.hashtags.join(' ')}
              onChange={(e) =>
                setEditingDay({
                  ...editingDay,
                  hashtags: e.target.value.split(/[\s,]+/).filter(Boolean),
                })
              }
            />
          </div>
        )}
      </Modal>

      <WhatsAppShareModal
        open={waOpen}
        onClose={() => setWaOpen(false)}
        initialMessage={waMessage}
        campaignTitle={waTitle}
      />
    </div>
  );
}
