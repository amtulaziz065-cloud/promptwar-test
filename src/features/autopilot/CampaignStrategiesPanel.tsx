import React, { useCallback, useEffect, useState } from 'react';
import {
  BookmarkCheck,
  CheckCircle2,
  Copy,
  ListChecks,
  MessageCircle,
  Pencil,
  Sparkles,
  Trash2,
} from 'lucide-react';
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
  Textarea,
} from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { formatDate, formatINR } from '@/lib/formatters';
import { parseNonNegativeNumber } from '@/lib/validators';
import { generateCampaignStrategy } from '@/services/aiService';
import {
  createCampaign,
  deleteCampaign,
  fetchCampaigns,
  updateCampaign,
} from '@/services/campaignService';
import type { SupportedLanguage } from '@/types/ai';
import type { Business, Campaign, CampaignStatus, Product } from '@/types/database';

const STATUS_OPTIONS: Array<{ value: CampaignStatus; label: string }> = [
  { value: 'draft', label: 'Draft' },
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'completed', label: 'Completed' },
];

const STATUS_BADGE: Record<CampaignStatus, 'default' | 'brand' | 'warning' | 'success'> = {
  draft: 'default',
  active: 'brand',
  paused: 'warning',
  completed: 'success',
};

const PLATFORM_OPTIONS = [
  { value: 'Instagram & WhatsApp', label: 'Instagram & WhatsApp' },
  { value: 'Instagram', label: 'Instagram' },
  { value: 'WhatsApp', label: 'WhatsApp' },
  { value: 'Facebook', label: 'Facebook' },
];

export function CampaignStrategiesPanel({
  business,
  products,
  language,
  onOpenWhatsApp,
}: {
  business: Business;
  products: Product[];
  language: SupportedLanguage;
  onOpenWhatsApp: (title: string, message: string) => void;
}) {
  const { user } = useAuth();
  const { toast } = useToast();

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | CampaignStatus>('all');

  // Strategy Generator / Editor draft
  const [objective, setObjective] = useState('Drive festive weekend orders and repeat local buyers');
  const [platform, setPlatform] = useState('Instagram & WhatsApp');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [budget, setBudget] = useState('1500');

  const [draftTitle, setDraftTitle] = useState('');
  const [draftDescription, setDraftDescription] = useState('');
  const [draftPromoMessage, setDraftPromoMessage] = useState('');
  const [draftStepsText, setDraftStepsText] = useState('');
  const [draftStatus, setDraftStatus] = useState<CampaignStatus>('draft');

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);

  const loadCampaigns = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchCampaigns(business.id);
      setCampaigns(list);
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Unable to load campaign history',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setLoading(false);
    }
  }, [business.id, toast]);

  useEffect(() => {
    loadCampaigns();
  }, [loadCampaigns]);

  const handleGenerateStrategy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (objective.trim().length < 3) {
      toast({ variant: 'warning', title: 'Enter a campaign objective first' });
      return;
    }

    const selectedProduct = products.find((p) => p.id === selectedProductId) ?? null;
    setGenerating(true);
    try {
      const res = await generateCampaignStrategy({
        goal: objective.trim(),
        language,
        platform,
        business: {
          name: business.name,
          category: business.category,
          location: business.location,
          description: business.description,
          target_audience: business.target_audience,
        },
        product: selectedProduct ? { name: selectedProduct.name, price: selectedProduct.price } : null,
      });

      setDraftTitle(res.title);
      setDraftDescription(res.description);
      setDraftPromoMessage(res.promotional_message);
      setDraftStepsText(res.action_steps.join('\n'));
      setDraftStatus('draft');
      toast({ variant: 'success', title: 'Campaign strategy generated' });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Strategy generation failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveNewCampaign = async () => {
    if (!user) return;
    if (draftTitle.trim().length < 2) {
      toast({ variant: 'warning', title: 'Campaign title must be at least 2 characters' });
      return;
    }

    setSaving(true);
    try {
      const steps = draftStepsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const created = await createCampaign(user.id, business.id, {
        product_id: selectedProductId || null,
        name: draftTitle.trim(),
        platform,
        status: draftStatus,
        objective,
        budget: parseNonNegativeNumber(budget, 0),
        description: draftDescription,
        promotional_message: draftPromoMessage,
        action_steps: steps,
      });

      setCampaigns((prev) => [created, ...prev]);
      setDraftTitle('');
      setDraftDescription('');
      setDraftPromoMessage('');
      setDraftStepsText('');
      toast({ variant: 'success', title: 'Campaign saved to Supabase history' });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Failed to save campaign',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (campaign: Campaign, nextStatus: CampaignStatus) => {
    if (!user) return;
    try {
      const updated = await updateCampaign(user.id, campaign.id, { status: nextStatus });
      setCampaigns((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      toast({ variant: 'success', title: `Status updated to ${nextStatus}` });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Could not update status',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    try {
      await deleteCampaign(user.id, id);
      setCampaigns((prev) => prev.filter((c) => c.id !== id));
      toast({ variant: 'success', title: 'Campaign deleted' });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleCopy = async (c: Campaign) => {
    const steps = Array.isArray(c.action_steps) ? c.action_steps : [];
    const text = `${c.name}\n${c.description}\n\nPromo Message:\n${c.promotional_message}\n\nAction Steps:\n${steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`;
    try {
      await navigator.clipboard.writeText(text);
      toast({ variant: 'success', title: 'Campaign copied' });
    } catch {
      toast({ variant: 'error', title: 'Clipboard permission denied' });
    }
  };

  const filteredCampaigns =
    statusFilter === 'all' ? campaigns : campaigns.filter((c) => c.status === statusFilter);

  return (
    <div className="space-y-6">
      {/* Strategy Generator */}
      <Card glow padding="lg">
        <CardHeader>
          <div>
            <CardTitle>AI Campaign Strategy Generator</CardTitle>
            <CardDescription>
              Generate a campaign title, description, promotional message, and actionable steps, then review, edit, and save.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleGenerateStrategy} className="grid gap-4 md:grid-cols-12 md:items-end">
            <div className="md:col-span-5">
              <Input
                label="Campaign Objective *"
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                placeholder="e.g. Launch monsoon chai combo for nearby office crowd"
              />
            </div>
            <div className="md:col-span-3">
              <Select
                label="Target Platform"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                options={PLATFORM_OPTIONS}
              />
            </div>
            <div className="md:col-span-2">
              <Input
                label="Budget (₹)"
                type="number"
                min={0}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
              />
            </div>
            <div className="md:col-span-2">
              <Select
                label="Product"
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                options={[
                  { value: '', label: 'All Catalog' },
                  ...products.map((p) => ({ value: p.id, label: p.name })),
                ]}
              />
            </div>
            <div className="md:col-span-12 flex justify-end">
              <Button
                type="submit"
                pill
                isLoading={generating}
                leftIcon={<Sparkles className="h-4 w-4" />}
              >
                Generate Strategy
              </Button>
            </div>
          </form>

          {/* Review & Edit Draft */}
          {(draftTitle || draftDescription || draftPromoMessage) && (
            <div className="mt-4 space-y-4 rounded-lg border border-line-brand/40 bg-surface-elevated/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-ink-primary">Review &amp; Edit Strategy Draft</h3>
                <Badge variant="brand">Ready to Save</Badge>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <Input
                    label="Campaign Title *"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                  />
                </div>
                <Select
                  label="Initial Status"
                  value={draftStatus}
                  onChange={(e) => setDraftStatus(e.target.value as CampaignStatus)}
                  options={STATUS_OPTIONS}
                />
              </div>
              <Textarea
                label="Strategy Description"
                rows={3}
                value={draftDescription}
                onChange={(e) => setDraftDescription(e.target.value)}
              />
              <Textarea
                label="Promotional Message"
                rows={3}
                value={draftPromoMessage}
                onChange={(e) => setDraftPromoMessage(e.target.value)}
              />
              <Textarea
                label="Actionable Steps (one per line)"
                rows={4}
                value={draftStepsText}
                onChange={(e) => setDraftStepsText(e.target.value)}
              />
              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  variant="ai"
                  pill
                  leftIcon={<MessageCircle className="h-4 w-4" />}
                  onClick={() => onOpenWhatsApp(draftTitle || 'Campaign', draftPromoMessage)}
                >
                  WhatsApp Preview
                </Button>
                <Button
                  pill
                  isLoading={saving}
                  leftIcon={<BookmarkCheck className="h-4 w-4" />}
                  onClick={handleSaveNewCampaign}
                >
                  Save Campaign
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Campaign History */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-ink-primary">
            Campaign History ({filteredCampaigns.length})
          </h2>
          <p className="text-xs text-ink-secondary">
            Track campaign status, edit details, or share active promos directly on WhatsApp.
          </p>
        </div>
        <div className="w-44">
          <Select
            aria-label="Filter campaigns by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | CampaignStatus)}
            options={[
              { value: 'all', label: 'All Statuses' },
              ...STATUS_OPTIONS,
            ]}
          />
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
        </div>
      ) : filteredCampaigns.length === 0 ? (
        <EmptyState
          icon={<ListChecks className="h-5 w-5" />}
          title="No saved campaigns yet"
          description="Generate a campaign strategy above, review or edit the copy and action steps, and click Save Campaign."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredCampaigns.map((c) => {
            const steps = Array.isArray(c.action_steps) ? c.action_steps : [];
            return (
              <Card key={c.id} interactive padding="lg" className="flex flex-col justify-between">
                <div>
                  <CardHeader className="mb-3">
                    <div className="min-w-0">
                      <CardTitle className="truncate">{c.name}</CardTitle>
                      <p className="mt-0.5 text-[11px] text-ink-muted tabular-nums">
                        {c.platform} · Budget {formatINR(c.budget)} · {formatDate(c.created_at)}
                      </p>
                    </div>
                    <Badge variant={STATUS_BADGE[c.status]}>{c.status}</Badge>
                  </CardHeader>

                  {c.description && (
                    <p className="text-xs leading-relaxed text-ink-secondary">{c.description}</p>
                  )}

                  {c.promotional_message && (
                    <div className="mt-3 rounded-md border border-line-brand/35 bg-brand-500/8 p-3 text-xs text-ink-primary">
                      <span className="mb-1 block text-[11px] font-semibold text-brand-400">
                        Promotional Message
                      </span>
                      {c.promotional_message}
                    </div>
                  )}

                  {steps.length > 0 && (
                    <div className="mt-3 rounded-md border border-line-subtle bg-surface-elevated/60 p-3 text-xs">
                      <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-ink-primary">
                        <CheckCircle2 className="h-3.5 w-3.5 text-status-success" />
                        Actionable Steps
                      </span>
                      <ol className="list-decimal space-y-1 pl-4 text-ink-secondary">
                        {steps.map((step, i) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>

                <CardContent className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle pt-3">
                  <div className="w-32">
                    <Select
                      aria-label={`Change status for ${c.name}`}
                      value={c.status}
                      onChange={(e) => handleStatusChange(c, e.target.value as CampaignStatus)}
                      options={STATUS_OPTIONS}
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditingCampaign(c)}
                      aria-label={`Edit ${c.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCopy(c)}
                      aria-label={`Copy ${c.name}`}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ai"
                      size="sm"
                      pill
                      leftIcon={<MessageCircle className="h-3.5 w-3.5" />}
                      onClick={() => onOpenWhatsApp(c.name, c.promotional_message || c.description)}
                    >
                      wa.me
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-status-danger hover:bg-status-danger-soft"
                      onClick={() => handleDelete(c.id)}
                      aria-label={`Delete ${c.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Edit Campaign Modal */}
      <Modal
        open={Boolean(editingCampaign)}
        onClose={() => setEditingCampaign(null)}
        title="Edit Campaign Strategy"
        footer={
          <>
            <Button variant="secondary" pill onClick={() => setEditingCampaign(null)}>
              Cancel
            </Button>
            <Button
              pill
              onClick={async () => {
                if (!user || !editingCampaign) return;
                try {
                  const updated = await updateCampaign(user.id, editingCampaign.id, {
                    name: editingCampaign.name,
                    platform: editingCampaign.platform,
                    status: editingCampaign.status,
                    budget: editingCampaign.budget,
                    description: editingCampaign.description,
                    promotional_message: editingCampaign.promotional_message,
                    action_steps: editingCampaign.action_steps,
                  });
                  setCampaigns((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
                  setEditingCampaign(null);
                  toast({ variant: 'success', title: 'Campaign updated' });
                } catch (err) {
                  toast({
                    variant: 'error',
                    title: 'Update failed',
                    description: err instanceof Error ? err.message : 'Please try again.',
                  });
                }
              }}
            >
              Save Changes
            </Button>
          </>
        }
      >
        {editingCampaign && (
          <div className="space-y-3.5">
            <Input
              label="Campaign Title"
              value={editingCampaign.name}
              onChange={(e) => setEditingCampaign({ ...editingCampaign, name: e.target.value })}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Select
                label="Status"
                value={editingCampaign.status}
                onChange={(e) =>
                  setEditingCampaign({
                    ...editingCampaign,
                    status: e.target.value as CampaignStatus,
                  })
                }
                options={STATUS_OPTIONS}
              />
              <Input
                label="Budget (₹)"
                type="number"
                min={0}
                value={String(editingCampaign.budget)}
                onChange={(e) =>
                  setEditingCampaign({
                    ...editingCampaign,
                    budget: parseNonNegativeNumber(e.target.value, 0),
                  })
                }
              />
            </div>
            <Textarea
              label="Description"
              rows={3}
              value={editingCampaign.description}
              onChange={(e) =>
                setEditingCampaign({ ...editingCampaign, description: e.target.value })
              }
            />
            <Textarea
              label="Promotional Message"
              rows={3}
              value={editingCampaign.promotional_message}
              onChange={(e) =>
                setEditingCampaign({ ...editingCampaign, promotional_message: e.target.value })
              }
            />
            <Textarea
              label="Actionable Steps (one per line)"
              rows={4}
              value={(editingCampaign.action_steps || []).join('\n')}
              onChange={(e) =>
                setEditingCampaign({
                  ...editingCampaign,
                  action_steps: e.target.value.split('\n'),
                })
              }
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
