import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BookmarkCheck,
  MessageCircle,
  Sparkles,
  Store,
  Tag,
  Trash2,
} from 'lucide-react';
import { PageHeader } from '@/components/layout';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Select,
  SkeletonCard,
  Tabs,
} from '@/components/ui';
import { OfferComparisonChart } from '@/features/smart-offers/OfferComparisonChart';
import { WhatsAppShareModal } from '@/features/whatsapp-assistant/WhatsAppShareModal';
import { useAuth } from '@/hooks/useAuth';
import { useBusiness } from '@/hooks/useBusiness';
import { useToast } from '@/hooks/useToast';
import { cn } from '@/lib/cn';
import { formatDate, formatINR, formatPercent } from '@/lib/formatters';
import { simulateAllOffers, simulateDiscountScenarios, type SimulatedOffer } from '@/lib/offerMath';
import { parseNonNegativeNumber } from '@/lib/validators';
import { generateOfferAdvice } from '@/services/aiService';
import { deleteSavedOffer, fetchSavedOffers, saveOffer } from '@/services/offerService';
import { fetchProducts } from '@/services/productService';
import type { OfferAdviceItem } from '@/types/ai';
import type { OfferType, Product, SavedOffer } from '@/types/database';

const OBJECTIVE_OPTIONS = [
  { value: 'Maximize Net Profit', label: 'Maximize Net Profit' },
  { value: 'Clear Existing Stock Fast', label: 'Clear Existing Stock Fast' },
  { value: 'Acquire First-Time Local Buyers', label: 'Acquire First-Time Local Buyers' },
  { value: 'Increase Average Order Value', label: 'Increase Average Order Value' },
];

export function SmartOffersPage() {
  const { user } = useAuth();
  const { business, loading: businessLoading } = useBusiness();
  const { toast } = useToast();

  const [tab, setTab] = useState<'simulator' | 'saved'>('simulator');
  const [products, setProducts] = useState<Product[]>([]);
  const [savedOffers, setSavedOffers] = useState<SavedOffer[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(false);

  // Simulator inputs
  const [selectedProductId, setSelectedProductId] = useState('');
  const [offerTitle, setOfferTitle] = useState('Weekend Special Offer');
  const [sellingPrice, setSellingPrice] = useState('450');
  const [productCost, setProductCost] = useState('200');
  const [stock, setStock] = useState('40');
  const [budget, setBudget] = useState('1500');
  const [objective, setObjective] = useState('Maximize Net Profit');

  // Offer levers
  const [discountPct, setDiscountPct] = useState('15');
  const [bundleSize, setBundleSize] = useState('3');
  const [bundleDiscountPct, setBundleDiscountPct] = useState('12');
  const [deliveryFee, setDeliveryFee] = useState('45');
  const [flashDiscountPct, setFlashDiscountPct] = useState('20');

  // AI commentary keyed by offer_type
  const [adviceMap, setAdviceMap] = useState<Partial<Record<OfferType, OfferAdviceItem>>>({});
  const [loadingAdvice, setLoadingAdvice] = useState(false);
  const [savingType, setSavingType] = useState<OfferType | null>(null);

  const [waOpen, setWaOpen] = useState(false);
  const [waMessage, setWaMessage] = useState('');
  const [waTitle, setWaTitle] = useState('');

  const loadData = useCallback(async () => {
    if (!business) return;
    setLoadingSaved(true);
    try {
      const [prodList, offersList] = await Promise.all([
        fetchProducts(business.id),
        fetchSavedOffers(business.id),
      ]);
      setProducts(prodList);
      setSavedOffers(offersList);
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Unable to load offers',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setLoadingSaved(false);
    }
  }, [business, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSelectProduct = (productId: string) => {
    setSelectedProductId(productId);
    const p = products.find((item) => item.id === productId);
    if (!p) return;
    setOfferTitle(`${p.name} Promo`);
    setSellingPrice(String(p.price));
    if (p.cost_price > 0) setProductCost(String(p.cost_price));
    setAdviceMap({});
  };

  // Deterministic code calculation (never by AI)
  const scenarios = useMemo(
    () =>
      simulateAllOffers({
        sellingPrice: parseNonNegativeNumber(sellingPrice, 0),
        productCost: parseNonNegativeNumber(productCost, 0),
        stock: parseNonNegativeNumber(stock, 0),
        budget: parseNonNegativeNumber(budget, 0),
        discountPct: parseNonNegativeNumber(discountPct, 15),
        bundleSize: Math.max(2, parseNonNegativeNumber(bundleSize, 3)),
        bundleDiscountPct: parseNonNegativeNumber(bundleDiscountPct, 12),
        deliveryFeePerOrder: parseNonNegativeNumber(deliveryFee, 45),
        limitedTimeDiscountPct: parseNonNegativeNumber(flashDiscountPct, 20),
      }),
    [
      sellingPrice,
      productCost,
      stock,
      budget,
      discountPct,
      bundleSize,
      bundleDiscountPct,
      deliveryFee,
      flashDiscountPct,
    ]
  );

  const lossCount = scenarios.filter((s) => s.is_loss).length;
  const discountScenarios = useMemo(
    () =>
      simulateDiscountScenarios({
        sellingPrice: parseNonNegativeNumber(sellingPrice, 0),
        productCost: parseNonNegativeNumber(productCost, 0),
        expectedQuantity: parseNonNegativeNumber(stock, 0),
        budget: parseNonNegativeNumber(budget, 0),
        customDiscountPct: parseNonNegativeNumber(discountPct, 15),
      }),
    [sellingPrice, productCost, stock, budget, discountPct]
  );
  const bestScenario = useMemo(
    () =>
      scenarios.reduce((best, curr) =>
        curr.projected_profit > best.projected_profit ? curr : best
      ),
    [scenarios]
  );

  const handleGetAiAdvice = async () => {
    if (!business) return;
    setLoadingAdvice(true);
    try {
      const selectedProduct = products.find((p) => p.id === selectedProductId);
      const res = await generateOfferAdvice({
        businessName: business.name,
        productName: selectedProduct?.name || offerTitle || 'Featured Product',
        objective,
        scenarios: scenarios.map((s) => ({
          offer_type: s.offer_type,
          label: s.label,
          projected_revenue: s.projected_revenue,
          projected_profit: s.projected_profit,
          profit_margin_pct: s.profit_margin_pct,
          is_loss: s.is_loss,
        })),
      });

      const nextMap: Partial<Record<OfferType, OfferAdviceItem>> = {};
      for (const item of res.advice) {
        nextMap[item.offer_type] = item;
      }
      setAdviceMap(nextMap);
      toast({ variant: 'success', title: 'AI appeal & risk analysis added' });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'AI advice failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setLoadingAdvice(false);
    }
  };

  const handleSaveScenario = async (scenario: SimulatedOffer) => {
    if (!user || !business) return;
    setSavingType(scenario.offer_type);
    try {
      const advice = adviceMap[scenario.offer_type];
      const created = await saveOffer(user.id, business.id, {
        product_id: selectedProductId || null,
        title: `${offerTitle.trim() || 'Offer'} — ${scenario.label}`,
        offer_type: scenario.offer_type,
        selling_price: parseNonNegativeNumber(sellingPrice, 0),
        product_cost: parseNonNegativeNumber(productCost, 0),
        stock: parseNonNegativeNumber(stock, 0),
        budget: parseNonNegativeNumber(budget, 0),
        objective,
        projected_revenue: scenario.projected_revenue,
        projected_profit: scenario.projected_profit,
        profit_margin_pct: scenario.profit_margin_pct,
        is_loss: scenario.is_loss,
        ai_appeal: advice?.appeal || '',
        ai_risks: advice?.risks || scenario.lossReason || '',
      });
      setSavedOffers((prev) => [created, ...prev]);
      toast({ variant: 'success', title: `Saved "${scenario.label}"` });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Save failed',
        description: err instanceof Error ? err.message : 'Could not save offer.',
      });
    } finally {
      setSavingType(null);
    }
  };

  const handleDeleteSaved = async (id: string) => {
    if (!user) return;
    try {
      await deleteSavedOffer(user.id, id);
      setSavedOffers((prev) => prev.filter((o) => o.id !== id));
      toast({ variant: 'success', title: 'Saved offer removed' });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Could not delete offer.',
      });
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
          title="Smart Offer Simulator"
          description="Test discount, BOGO, bundle, free delivery, and limited-time offers before launching."
        />
        <EmptyState
          icon={<Store className="h-5 w-5" />}
          title="Set up your Business Profile first"
          description="Create your business profile so you can simulate and save promotional offers."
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
        title="Smart Offer Simulator"
        description="Revenue and profit margins are calculated deterministically in code. Gemini explains customer appeal & risks."
        badge={<Badge variant="brand">Margin Guard</Badge>}
        actions={
          <Tabs
            activeId={tab}
            onChange={(id) => setTab(id as 'simulator' | 'saved')}
            items={[
              { id: 'simulator', label: 'Simulator', icon: <Tag className="h-3.5 w-3.5" /> },
              {
                id: 'saved',
                label: `Saved (${savedOffers.length})`,
                icon: <BookmarkCheck className="h-3.5 w-3.5" />,
              },
            ]}
          />
        }
      />

      {tab === 'simulator' ? (
        <div className="space-y-6">
          {/* Input Panel */}
          <Card glow padding="lg">
            <CardHeader>
              <div>
                <CardTitle>Offer Economics</CardTitle>
                <CardDescription>
                  Adjust prices, cost, stock, and promo budget — comparisons update instantaneously.
                </CardDescription>
              </div>
              <Button
                variant="ai"
                pill
                isLoading={loadingAdvice}
                leftIcon={<Sparkles className="h-4 w-4" />}
                onClick={handleGetAiAdvice}
              >
                Explain Appeal &amp; Risks (AI)
              </Button>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {products.length > 0 && (
                  <Select
                    label="Load from Product Catalog"
                    value={selectedProductId}
                    onChange={(e) => handleSelectProduct(e.target.value)}
                    options={[
                      { value: '', label: '— Custom numbers —' },
                      ...products.map((p) => ({
                        value: p.id,
                        label: `${p.name} (${formatINR(p.price)})`,
                      })),
                    ]}
                  />
                )}
                <Input
                  label="Campaign / Offer Title"
                  value={offerTitle}
                  onChange={(e) => setOfferTitle(e.target.value)}
                />
                <Select
                  label="Objective"
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  options={OBJECTIVE_OPTIONS}
                />
                <Input
                  label="Promo / Ad Budget (₹)"
                  type="number"
                  min={0}
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Input
                  label="Selling Price (₹)"
                  type="number"
                  min={0}
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                />
                <Input
                  label="Product Cost (₹)"
                  type="number"
                  min={0}
                  value={productCost}
                  onChange={(e) => setProductCost(e.target.value)}
                />
                <Input
                  label="Expected Sales Quantity (units)"
                  type="number"
                  min={0}
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                />
                <Input
                  label="Discount % / Flash %"
                  type="number"
                  min={0}
                  max={95}
                  value={discountPct}
                  onChange={(e) => {
                    setDiscountPct(e.target.value);
                    setFlashDiscountPct(e.target.value);
                  }}
                  hint="Applies to Flat Discount; tune Flash Deal below if different."
                />
              </div>

              <div className="grid gap-4 rounded-md border border-line-subtle bg-surface-elevated/60 p-3.5 sm:grid-cols-2 lg:grid-cols-4">
                <Input
                  label="Bundle Size (units)"
                  type="number"
                  min={2}
                  value={bundleSize}
                  onChange={(e) => setBundleSize(e.target.value)}
                />
                <Input
                  label="Bundle Discount (%)"
                  type="number"
                  min={0}
                  max={95}
                  value={bundleDiscountPct}
                  onChange={(e) => setBundleDiscountPct(e.target.value)}
                />
                <Input
                  label="Delivery Cost / Order (₹)"
                  type="number"
                  min={0}
                  value={deliveryFee}
                  onChange={(e) => setDeliveryFee(e.target.value)}
                />
                <Input
                  label="Limited-Time Flash (%)"
                  type="number"
                  min={0}
                  max={95}
                  value={flashDiscountPct}
                  onChange={(e) => setFlashDiscountPct(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          {lossCount > 0 && (
            <Alert
              variant="danger"
              title={`Loss warning: ${lossCount} of 5 simulated offers lose money at these inputs`}
            >
              Red-flagged offers have negative net profit or a unit cost higher than the offer price.
              Raise selling price, lower discount %, or reduce promo budget before launching.
            </Alert>
          )}

          {/* Recharts Comparison */}
          <OfferComparisonChart scenarios={scenarios} />

          {/* Deterministic Discount Scenario Comparison Table */}
          <Card padding="none" className="overflow-hidden">
            <CardHeader className="p-5 pb-3">
              <div>
                <CardTitle>Discount Scenario Comparison (Deterministic Code Math)</CardTitle>
                <CardDescription>
                  Compares discounted selling price, revenue, total cost (product cost + promo budget), net profit, and margin across discount tiers.
                </CardDescription>
              </div>
              <Badge variant="brand">Read-Only Math</Badge>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-xs">
                <thead className="border-y border-line-subtle bg-surface-elevated/60 text-[11px] uppercase tracking-wider text-ink-muted">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Discount %</th>
                    <th className="px-3 py-3 font-semibold">Discounted Price</th>
                    <th className="px-3 py-3 font-semibold">Revenue</th>
                    <th className="px-3 py-3 font-semibold">Total Cost</th>
                    <th className="px-3 py-3 font-semibold">Net Profit</th>
                    <th className="px-3 py-3 font-semibold">Profit Margin</th>
                    <th className="px-4 py-3 text-right font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-subtle tabular-nums">
                  {discountScenarios.map((row) => {
                    const isSelected = row.discountPct === Math.round(parseNonNegativeNumber(discountPct, 15));
                    return (
                      <tr
                        key={row.discountPct}
                        className={cn(
                          'transition-colors hover:bg-surface-elevated/40',
                          isSelected && 'bg-brand-500/8'
                        )}
                      >
                        <td className="px-4 py-3 font-semibold text-ink-primary">
                          {row.discountPct}% {isSelected && <span className="text-[10px] text-brand-400">(Selected)</span>}
                        </td>
                        <td className="px-3 py-3 text-ink-primary">{formatINR(row.discountedSellingPrice)}</td>
                        <td className="px-3 py-3 text-ink-primary">{formatINR(row.revenue)}</td>
                        <td className="px-3 py-3 text-ink-secondary">{formatINR(row.totalCost)}</td>
                        <td
                          className={cn(
                            'px-3 py-3 font-semibold',
                            row.isLoss ? 'text-status-danger' : 'text-status-success'
                          )}
                        >
                          {formatINR(row.profit)}
                        </td>
                        <td
                          className={cn(
                            'px-3 py-3 font-medium',
                            row.isLoss ? 'text-status-danger' : 'text-brand-400'
                          )}
                        >
                          {formatPercent(row.profitMarginPct)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Badge variant={row.isLoss ? 'danger' : row.isProfitable ? 'success' : 'warning'}>
                            {row.isLoss ? 'Loss-making' : row.isProfitable ? 'Profitable' : 'Break-even'}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </CardContent>
          </Card>

          {/* 5 Offer Comparison Cards */}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {scenarios.map((s) => {
              const isBest =
                !s.is_loss &&
                s.offer_type === bestScenario.offer_type &&
                s.projected_profit > 0;
              const advice = adviceMap[s.offer_type];

              return (
                <Card
                  key={s.offer_type}
                  interactive
                  padding="lg"
                  className={cn(
                    'flex flex-col justify-between',
                    s.is_loss && 'border-status-danger/45 bg-status-danger-soft/15',
                    isBest && 'border-line-brand bg-card-sheen'
                  )}
                >
                  <div>
                    <div className="mb-3 flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-ink-primary">{s.label}</h3>
                        <p className="mt-0.5 text-[11px] text-ink-muted">{s.formulaSummary}</p>
                      </div>
                      {s.is_loss ? (
                        <Badge variant="danger">
                          <AlertTriangle className="h-3 w-3" />
                          Loss
                        </Badge>
                      ) : isBest ? (
                        <Badge variant="success">Top Profit</Badge>
                      ) : (
                        <Badge variant="brand">Profitable</Badge>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2 rounded-md border border-line-subtle bg-surface-elevated/70 p-3 text-center">
                      <div>
                        <p className="text-[10px] uppercase text-ink-muted">Revenue</p>
                        <p className="mt-0.5 tabular-nums text-sm font-bold text-ink-primary">
                          {formatINR(s.projected_revenue)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase text-ink-muted">Net Profit</p>
                        <p
                          className={cn(
                            'mt-0.5 tabular-nums text-sm font-bold',
                            s.is_loss ? 'text-status-danger' : 'text-status-success'
                          )}
                        >
                          {formatINR(s.projected_profit)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase text-ink-muted">Margin</p>
                        <p
                          className={cn(
                            'mt-0.5 tabular-nums text-sm font-bold',
                            s.is_loss ? 'text-status-danger' : 'text-brand-400'
                          )}
                        >
                          {formatPercent(s.profit_margin_pct)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 space-y-1 text-[11px] text-ink-secondary tabular-nums">
                      <p>
                        Max orders from stock: <strong className="text-ink-primary">{s.ordersCount}</strong>{' '}
                        ({s.unitsSold} units)
                      </p>
                      <p>
                        Product + fulfillment cost:{' '}
                        <strong className="text-ink-primary">
                          {formatINR(s.totalProductCost + s.extraFulfillmentCost)}
                        </strong>{' '}
                        · Budget: <strong className="text-ink-primary">{formatINR(s.promoBudget)}</strong>
                      </p>
                      <p>
                        Break-even orders:{' '}
                        <strong className="text-ink-primary">
                          {s.breakEvenOrders !== null ? s.breakEvenOrders : 'Not achievable (negative unit margin)'}
                        </strong>
                      </p>
                    </div>

                    {s.lossReason && (
                      <Alert variant="danger" className="mt-3">
                        {s.lossReason}
                      </Alert>
                    )}

                    {advice && (
                      <div className="mt-3 space-y-2 rounded-md border border-line-brand/40 bg-brand-500/8 p-3 text-xs">
                        <div>
                          <span className="font-semibold text-brand-400">Appeal: </span>
                          <span className="text-ink-primary">{advice.appeal}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-status-warning">Risks: </span>
                          <span className="text-ink-secondary">{advice.risks}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle pt-3">
                    <Button
                      variant="ai"
                      size="sm"
                      pill
                      leftIcon={<MessageCircle className="h-3.5 w-3.5" />}
                      onClick={() => {
                        setWaTitle(s.label);
                        setWaMessage(
                          `Special offer from ${business.name}! 🎉\n\n${offerTitle}: ${s.label} — only ${formatINR(s.effectivePricePerOrder)} per order.\n\nLimited stock available. Reply to book yours today!`
                        );
                        setWaOpen(true);
                      }}
                    >
                      wa.me
                    </Button>
                    <Button
                      variant={s.is_loss ? 'secondary' : 'primary'}
                      size="sm"
                      pill
                      isLoading={savingType === s.offer_type}
                      leftIcon={<BookmarkCheck className="h-3.5 w-3.5" />}
                      onClick={() => handleSaveScenario(s)}
                    >
                      Save Offer
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      ) : loadingSaved ? (
        <div className="grid gap-4 md:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : savedOffers.length === 0 ? (
        <EmptyState
          icon={<BookmarkCheck className="h-5 w-5" />}
          title="No saved offers yet"
          description="Compare offers in the Simulator tab and save promising promotions to track them here."
          action={
            <Button pill onClick={() => setTab('simulator')}>
              Open Simulator
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {savedOffers.map((offer) => (
            <Card key={offer.id} interactive padding="lg">
              <CardHeader className="mb-2">
                <div>
                  <CardTitle>{offer.title}</CardTitle>
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    {offer.objective} · Saved {formatDate(offer.created_at)}
                  </p>
                </div>
                <Badge variant={offer.is_loss ? 'danger' : 'success'}>
                  {offer.is_loss ? 'Loss Risk' : `${formatPercent(offer.profit_margin_pct)} margin`}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex flex-wrap gap-4 tabular-nums">
                  <span>
                    Revenue: <strong className="text-ink-primary">{formatINR(offer.projected_revenue)}</strong>
                  </span>
                  <span>
                    Profit:{' '}
                    <strong className={offer.is_loss ? 'text-status-danger' : 'text-status-success'}>
                      {formatINR(offer.projected_profit)}
                    </strong>
                  </span>
                  <span>
                    Stock: <strong className="text-ink-primary">{offer.stock}</strong>
                  </span>
                </div>
                {offer.ai_appeal && (
                  <p className="text-ink-secondary">
                    <strong className="text-brand-400">Appeal: </strong>
                    {offer.ai_appeal}
                  </p>
                )}
                {offer.ai_risks && (
                  <p className="text-ink-secondary">
                    <strong className="text-status-warning">Risks: </strong>
                    {offer.ai_risks}
                  </p>
                )}
                <div className="flex items-center justify-between border-t border-line-subtle pt-3">
                  <Button
                    variant="ai"
                    size="sm"
                    pill
                    leftIcon={<MessageCircle className="h-3.5 w-3.5" />}
                    onClick={() => {
                      setWaTitle(offer.title);
                      setWaMessage(
                        `Special offer from ${business.name}! 🎉\n\n${offer.title} — ${offer.objective}.\n\nReply now to claim this offer!`
                      );
                      setWaOpen(true);
                    }}
                  >
                    wa.me
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-status-danger hover:bg-status-danger-soft"
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => handleDeleteSaved(offer.id)}
                  >
                    Delete
                  </Button>
                </div>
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
