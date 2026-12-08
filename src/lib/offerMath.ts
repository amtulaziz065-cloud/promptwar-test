import type { OfferType } from '@/types/database';

export interface OfferSimulationInput {
  sellingPrice: number;
  productCost: number;
  stock: number;
  budget: number;
  discountPct: number;
  bundleSize: number;
  bundleDiscountPct: number;
  deliveryFeePerOrder: number;
  limitedTimeDiscountPct: number;
}

export interface SimulatedOffer {
  offer_type: OfferType;
  label: string;
  formulaSummary: string;
  ordersCount: number;
  unitsSold: number;
  effectivePricePerOrder: number;
  projected_revenue: number;
  totalProductCost: number;
  extraFulfillmentCost: number;
  promoBudget: number;
  projected_profit: number;
  profit_margin_pct: number;
  breakEvenOrders: number | null;
  is_loss: boolean;
  lossReason: string | null;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function buildScenario(params: {
  offer_type: OfferType;
  label: string;
  formulaSummary: string;
  unitsPerOrder: number;
  pricePerOrder: number;
  extraCostPerOrder?: number;
  input: OfferSimulationInput;
}): SimulatedOffer {
  const {
    offer_type,
    label,
    formulaSummary,
    unitsPerOrder,
    pricePerOrder,
    extraCostPerOrder = 0,
    input,
  } = params;

  const safeStock = Math.max(0, Math.floor(input.stock));
  const safeCost = Math.max(0, input.productCost);
  const safeBudget = Math.max(0, input.budget);
  const safeOrderPrice = Math.max(0, pricePerOrder);

  const ordersCount = unitsPerOrder > 0 ? Math.floor(safeStock / unitsPerOrder) : 0;
  const unitsSold = ordersCount * unitsPerOrder;

  const projected_revenue = round2(ordersCount * safeOrderPrice);
  const totalProductCost = round2(unitsSold * safeCost);
  const extraFulfillmentCost = round2(ordersCount * Math.max(0, extraCostPerOrder));
  const projected_profit = round2(
    projected_revenue - totalProductCost - extraFulfillmentCost - safeBudget
  );

  const profit_margin_pct =
    projected_revenue > 0 ? round2((projected_profit / projected_revenue) * 100) : 0;

  const contributionPerOrder =
    safeOrderPrice - unitsPerOrder * safeCost - Math.max(0, extraCostPerOrder);

  const breakEvenOrders =
    contributionPerOrder > 0 ? Math.ceil(safeBudget / contributionPerOrder) : null;

  const is_loss = projected_profit < 0 || contributionPerOrder < 0;

  let lossReason: string | null = null;
  if (contributionPerOrder < 0) {
    lossReason = `Unit/order cost (₹${round2(unitsPerOrder * safeCost + extraCostPerOrder)}) exceeds offer price (₹${round2(safeOrderPrice)}).`;
  } else if (projected_profit < 0) {
    lossReason =
      ordersCount === 0
        ? 'Insufficient stock to fulfill an order and recover promo budget.'
        : `Gross profit does not cover your ₹${round2(safeBudget)} promo budget (need ${breakEvenOrders ?? 'more'} orders to break even).`;
  }

  return {
    offer_type,
    label,
    formulaSummary,
    ordersCount,
    unitsSold,
    effectivePricePerOrder: round2(safeOrderPrice),
    projected_revenue,
    totalProductCost,
    extraFulfillmentCost,
    promoBudget: round2(safeBudget),
    projected_profit,
    profit_margin_pct,
    breakEvenOrders,
    is_loss,
    lossReason,
  };
}

/**
 * Deterministic financial simulation for all 5 promotional offer types.
 * Never delegated to AI — guarantees exact ₹ revenue, cost, profit, and margin math.
 */
export function simulateAllOffers(input: OfferSimulationInput): SimulatedOffer[] {
  const selling = Math.max(0, input.sellingPrice);
  const discountPct = Math.min(95, Math.max(0, input.discountPct));
  const bundleSize = Math.max(2, Math.floor(input.bundleSize));
  const bundleDiscountPct = Math.min(95, Math.max(0, input.bundleDiscountPct));
  const deliveryFee = Math.max(0, input.deliveryFeePerOrder);
  const flashPct = Math.min(95, Math.max(0, input.limitedTimeDiscountPct));

  return [
    buildScenario({
      offer_type: 'discount',
      label: `${discountPct}% Flat Discount`,
      formulaSummary: `1 unit @ ${discountPct}% off (₹${round2(selling * (1 - discountPct / 100))})`,
      unitsPerOrder: 1,
      pricePerOrder: selling * (1 - discountPct / 100),
      input,
    }),
    buildScenario({
      offer_type: 'bogo',
      label: 'Buy 1 Get 1 Free (BOGO)',
      formulaSummary: `2 units for price of 1 (₹${round2(selling)})`,
      unitsPerOrder: 2,
      pricePerOrder: selling,
      input,
    }),
    buildScenario({
      offer_type: 'bundle',
      label: `Bundle (${bundleSize} Pack @ ${bundleDiscountPct}% Off)`,
      formulaSummary: `${bundleSize} units @ ${bundleDiscountPct}% off`,
      unitsPerOrder: bundleSize,
      pricePerOrder: selling * bundleSize * (1 - bundleDiscountPct / 100),
      input,
    }),
    buildScenario({
      offer_type: 'free_delivery',
      label: 'Free Local Delivery',
      formulaSummary: `Full price ₹${round2(selling)} − ₹${round2(deliveryFee)} delivery/order`,
      unitsPerOrder: 1,
      pricePerOrder: selling,
      extraCostPerOrder: deliveryFee,
      input,
    }),
    buildScenario({
      offer_type: 'limited_time',
      label: `Flash Deal (${flashPct}% Off)`,
      formulaSummary: `Urgency 48h promo @ ${flashPct}% off`,
      unitsPerOrder: 1,
      pricePerOrder: selling * (1 - flashPct / 100),
      input,
    }),
  ];
}

export interface DiscountScenarioRow {
  discountPct: number;
  discountedSellingPrice: number;
  expectedQuantity: number;
  revenue: number;
  totalProductCost: number;
  promoBudget: number;
  totalCost: number;
  profit: number;
  profitMarginPct: number;
  isProfitable: boolean;
  isLoss: boolean;
}

/**
 * Deterministic side-by-side comparison across discount percentages (5%..30% + custom %).
 * Performs all revenue, total cost, profit, and profit-margin math strictly in code.
 */
export function simulateDiscountScenarios(params: {
  sellingPrice: number;
  productCost: number;
  expectedQuantity: number;
  budget: number;
  customDiscountPct: number;
}): DiscountScenarioRow[] {
  const selling = Math.max(0, params.sellingPrice);
  const cost = Math.max(0, params.productCost);
  const qty = Math.max(0, Math.floor(params.expectedQuantity));
  const budget = Math.max(0, params.budget);
  const custom = Math.min(95, Math.max(0, Math.round(params.customDiscountPct)));

  const tiers = Array.from(new Set([5, 10, 15, 20, 25, 30, custom])).sort((a, b) => a - b);

  return tiers.map((pct) => {
    const discountedSellingPrice = round2(selling * (1 - pct / 100));
    const revenue = round2(discountedSellingPrice * qty);
    const totalProductCost = round2(cost * qty);
    const totalCost = round2(totalProductCost + budget);
    const profit = round2(revenue - totalCost);
    const profitMarginPct = revenue > 0 ? round2((profit / revenue) * 100) : 0;
    const isLoss = profit < 0 || discountedSellingPrice < cost;

    return {
      discountPct: pct,
      discountedSellingPrice,
      expectedQuantity: qty,
      revenue,
      totalProductCost,
      promoBudget: round2(budget),
      totalCost,
      profit,
      profitMarginPct,
      isProfitable: !isLoss && profit > 0,
      isLoss,
    };
  });
}
