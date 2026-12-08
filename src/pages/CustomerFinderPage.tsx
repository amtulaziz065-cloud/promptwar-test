import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BookmarkCheck,
  Copy,
  Filter,
  MessageCircle,
  RefreshCw,
  Sparkles,
  Store,
  Trash2,
  Users,
} from 'lucide-react';
import { PageHeader } from '@/components/layout';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Select,
  SkeletonCard,
} from '@/components/ui';
import { WhatsAppShareModal } from '@/features/whatsapp-assistant/WhatsAppShareModal';
import { useAuth } from '@/hooks/useAuth';
import { useBusiness } from '@/hooks/useBusiness';
import { useToast } from '@/hooks/useToast';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/formatters';
import { generateCustomerSegments } from '@/services/aiService';
import {
  deleteCustomerSegmentSet,
  fetchCustomerSegmentSets,
  saveCustomerSegmentSet,
} from '@/services/customerSegmentService';
import { fetchProducts } from '@/services/productService';
import type { CustomerSegment } from '@/types/ai';
import type { CustomerSegmentSet, Product } from '@/types/database';

export function CustomerFinderPage() {
  const { user } = useAuth();
  const { business, loading: businessLoading } = useBusiness();
  const { toast } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [savedSets, setSavedSets] = useState<CustomerSegmentSet[]>([]);
  const [activeSetId, setActiveSetId] = useState<string | null>(null);
  const [loadingSaved, setLoadingSaved] = useState(false);

  // Discovery targeting filters
  const [filterLocation, setFilterLocation] = useState('');
  const [filterProductCategory, setFilterProductCategory] = useState('');
  const [filterInterests, setFilterInterests] = useState('');
  const [filterTargetAudience, setFilterTargetAudience] = useState('');
  const [focusGoal, setFocusGoal] = useState('');

  // Client-side filter over displayed segments
  const [platformFilter, setPlatformFilter] = useState('all');
  const [keywordFilter, setKeywordFilter] = useState('');

  const [segments, setSegments] = useState<CustomerSegment[]>([]);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);

  const [waOpen, setWaOpen] = useState(false);
  const [waMessage, setWaMessage] = useState('');
  const [waTitle, setWaTitle] = useState('');

  const initializedBusinessRef = useRef<string | null>(null);

  const loadWorkspace = useCallback(async () => {
    if (!business) return;
    setLoadingSaved(true);
    try {
      const [prodList, setList] = await Promise.all([
        fetchProducts(business.id).catch(() => [] as Product[]),
        fetchCustomerSegmentSets(business.id),
      ]);
      setProducts(prodList);
      setSavedSets(setList);

      if (initializedBusinessRef.current !== business.id) {
        initializedBusinessRef.current = business.id;
        setFilterLocation(business.location || '');
        setFilterTargetAudience(business.target_audience || '');
        setFilterProductCategory(business.category || '');
        if (setList.length > 0) {
          const latest = setList[0];
          setActiveSetId(latest.id);
          setFocusGoal(latest.focus_goal);
          setSegments(Array.isArray(latest.segments) ? latest.segments : []);
        }
      }
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Unable to load saved segments',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setLoadingSaved(false);
    }
  }, [business, toast]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const categoryOptions = useMemo(() => {
    const set = new Set<string>();
    if (business?.category) set.add(business.category);
    for (const p of products) {
      if (p.category) set.add(p.category);
    }
    return [
      { value: '', label: 'All Categories' },
      ...Array.from(set).map((c) => ({ value: c, label: c })),
    ];
  }, [business?.category, products]);

  const displayedSegments = useMemo(() => {
    const q = keywordFilter.trim().toLowerCase();
    return segments.filter((seg) => {
      if (
        platformFilter !== 'all' &&
        !seg.best_platform.toLowerCase().includes(platformFilter.toLowerCase())
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        seg.name,
        seg.age_range,
        seg.best_platform,
        seg.recommended_message,
        ...seg.interests,
        ...seg.motivations,
        ...seg.concerns,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [segments, platformFilter, keywordFilter]);

  const handleGenerate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!business) return;
    setGenerating(true);
    try {
      const res = await generateCustomerSegments({
        business: {
          name: business.name,
          category: business.category,
          location: business.location,
          description: business.description,
          target_audience: business.target_audience,
        },
        products: products.map((p) => ({
          name: p.name,
          price: p.price,
          category: p.category,
        })),
        filters: {
          location: filterLocation.trim() || undefined,
          interests: filterInterests.trim() || undefined,
          productCategory: filterProductCategory.trim() || undefined,
          targetAudience: filterTargetAudience.trim() || undefined,
        },
        focusGoal: focusGoal.trim() || undefined,
      });
      setActiveSetId(null);
      setSegments(res.segments);
      toast({ variant: 'success', title: 'Customer segment hypotheses generated' });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Could not generate segments',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveSet = async () => {
    if (!user || !business || segments.length === 0) return;
    setSaving(true);
    const labelSummary = [
      focusGoal.trim() || filterProductCategory.trim() || 'Audience Hypotheses',
      filterLocation.trim(),
    ]
      .filter(Boolean)
      .join(' · ');

    try {
      const saved = await saveCustomerSegmentSet(user.id, business.id, {
        focus_goal: labelSummary,
        segments,
      });
      setSavedSets((prev) => [saved, ...prev]);
      setActiveSetId(saved.id);
      toast({ variant: 'success', title: 'Customer segments saved to Supabase' });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Could not save segments',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSet = async (id: string) => {
    if (!user) return;
    try {
      await deleteCustomerSegmentSet(user.id, id);
      setSavedSets((prev) => prev.filter((item) => item.id !== id));
      if (activeSetId === id) {
        setActiveSetId(null);
        setSegments([]);
      }
      toast({ variant: 'success', title: 'Saved segment set deleted' });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Could not delete segment set.',
      });
    }
  };

  const handleCopyMessage = async (seg: CustomerSegment) => {
    try {
      await navigator.clipboard.writeText(seg.recommended_message);
      toast({ variant: 'success', title: `Message for "${seg.name}" copied` });
    } catch {
      toast({ variant: 'error', title: 'Clipboard permission denied' });
    }
  };

  if (businessLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <SkeletonCard lines={5} />
        <SkeletonCard lines={5} />
      </div>
    );
  }

  if (!business) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Customer Finder"
          description="Discover likely buyer personas and tailored messaging for your business."
        />
        <EmptyState
          icon={<Store className="h-5 w-5" />}
          title="Set up your Business Profile first"
          description="Gemini needs your business category, city, and product offering to propose customer segments."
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
        title="Customer Finder"
        description={`Audience segmentation for ${business.name} (${business.location})`}
        badge={<Badge variant="ai">AI Hypotheses</Badge>}
        actions={
          segments.length > 0 && !activeSetId ? (
            <Button
              pill
              isLoading={saving}
              leftIcon={<BookmarkCheck className="h-4 w-4" />}
              onClick={handleSaveSet}
            >
              Save Segments
            </Button>
          ) : undefined
        }
      />

      <Alert variant="warning" title="AI-generated hypotheses, not verified customer data">
        These segments represent aggregate buyer hypotheses — never real individuals or scraped contact
        details. Validate actual responses in your Analytics dashboard.
      </Alert>

      <Card glow padding="lg">
        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Input
              label="Location"
              placeholder="e.g. Indiranagar, Bengaluru"
              value={filterLocation}
              onChange={(e) => setFilterLocation(e.target.value)}
            />
            <Select
              label="Product Category"
              value={filterProductCategory}
              onChange={(e) => setFilterProductCategory(e.target.value)}
              options={categoryOptions}
            />
            <Input
              label="Interests"
              placeholder="e.g. Specialty coffee, gifting, festive sweets"
              value={filterInterests}
              onChange={(e) => setFilterInterests(e.target.value)}
            />
            <Input
              label="Target Audience"
              placeholder="e.g. Young professionals, families"
              value={filterTargetAudience}
              onChange={(e) => setFilterTargetAudience(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Input
                label="Campaign Focus / Occasion (optional)"
                placeholder="e.g. Office lunch crowd, weekend walk-ins, Diwali gifting..."
                value={focusGoal}
                onChange={(e) => setFocusGoal(e.target.value)}
              />
            </div>
            <Button
              type="submit"
              pill
              isLoading={generating}
              leftIcon={
                segments.length > 0 ? (
                  <RefreshCw className="h-4 w-4" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )
              }
            >
              {segments.length > 0 ? 'Regenerate Segments' : 'Find Customer Segments'}
            </Button>
          </div>
        </form>
      </Card>

      {savedSets.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-ink-muted">Saved analyses:</span>
          {savedSets.map((item) => (
            <div
              key={item.id}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors',
                activeSetId === item.id
                  ? 'border-line-brand bg-brand-500/15 text-ink-primary'
                  : 'border-line-subtle bg-surface-card text-ink-secondary hover:border-line-strong'
              )}
            >
              <button
                type="button"
                onClick={() => {
                  setActiveSetId(item.id);
                  setFocusGoal(item.focus_goal);
                  setSegments(Array.isArray(item.segments) ? item.segments : []);
                }}
                className="font-medium"
              >
                {item.focus_goal} ({formatDate(item.created_at)})
              </button>
              <button
                type="button"
                aria-label={`Delete ${item.focus_goal}`}
                onClick={() => handleDeleteSet(item.id)}
                className="rounded-full p-0.5 text-ink-muted hover:text-status-danger"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {segments.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
            <Filter className="h-3.5 w-3.5" />
            Filter results:
          </div>
          <div className="w-44">
            <Select
              aria-label="Filter segments by platform"
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Platforms' },
                { value: 'Instagram', label: 'Instagram' },
                { value: 'WhatsApp', label: 'WhatsApp' },
                { value: 'Facebook', label: 'Facebook' },
              ]}
            />
          </div>
          <div className="w-full max-w-xs">
            <Input
              pill
              placeholder="Filter by interest, age, or keyword..."
              value={keywordFilter}
              onChange={(e) => setKeywordFilter(e.target.value)}
            />
          </div>
        </div>
      )}

      {generating || loadingSaved ? (
        <div className="grid gap-4 md:grid-cols-2">
          <SkeletonCard lines={5} />
          <SkeletonCard lines={5} />
          <SkeletonCard lines={5} />
          <SkeletonCard lines={5} />
        </div>
      ) : displayedSegments.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title={segments.length === 0 ? 'Generate your first customer segment hypotheses' : 'No matching segments'}
          description={
            segments.length === 0
              ? 'Set your location, product category, interests, and target audience above, then click Find Customer Segments.'
              : 'Clear or adjust your filter keywords above.'
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {displayedSegments.map((seg, idx) => (
            <Card key={`${seg.name}-${idx}`} interactive padding="lg" className="flex flex-col justify-between">
              <div>
                <CardHeader className="mb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle>{seg.name}</CardTitle>
                      <Badge variant="brand">{seg.age_range}</Badge>
                    </div>
                    <p className="mt-1 text-[11px] font-medium text-ink-muted">
                      Hypothesis · Best channel: <span className="text-brand-400">{seg.best_platform}</span>
                    </p>
                  </div>
                  <Badge variant="warning">Hypothesis</Badge>
                </CardHeader>

                <div className="space-y-3 text-xs">
                  <div>
                    <p className="mb-1.5 font-semibold text-ink-primary">Interests</p>
                    <div className="flex flex-wrap gap-1.5">
                      {seg.interests.map((item, i) => (
                        <Badge key={i}>{item}</Badge>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-md border border-line-subtle bg-surface-elevated/60 p-3">
                      <p className="mb-1 font-semibold text-status-success">Motivations</p>
                      <ul className="list-disc space-y-1 pl-4 text-ink-secondary">
                        {seg.motivations.map((m, i) => (
                          <li key={i}>{m}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-md border border-line-subtle bg-surface-elevated/60 p-3">
                      <p className="mb-1 font-semibold text-status-warning flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" />
                        Concerns
                      </p>
                      <ul className="list-disc space-y-1 pl-4 text-ink-secondary">
                        {seg.concerns.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="rounded-md border border-line-brand/40 bg-brand-500/8 p-3">
                    <p className="mb-1 font-semibold text-brand-400">Recommended Message</p>
                    <p className="leading-relaxed text-ink-primary">{seg.recommended_message}</p>
                  </div>
                </div>
              </div>

              <CardContent className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-line-subtle pt-3">
                <Button
                  variant="secondary"
                  size="sm"
                  pill
                  leftIcon={<Copy className="h-3.5 w-3.5" />}
                  onClick={() => handleCopyMessage(seg)}
                >
                  Copy Message
                </Button>
                <Button
                  variant="ai"
                  size="sm"
                  pill
                  leftIcon={<MessageCircle className="h-3.5 w-3.5" />}
                  onClick={() => {
                    setWaTitle(seg.name);
                    setWaMessage(seg.recommended_message);
                    setWaOpen(true);
                  }}
                >
                  Share via wa.me
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <WhatsAppShareModal
        open={waOpen}
        onClose={() => setWaOpen(false)}
        initialMessage={waMessage}
        campaignTitle={waTitle}
      />
    </div>
  );
}
