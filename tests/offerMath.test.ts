import assert from 'node:assert/strict';
import test from 'node:test';
import { simulateAllOffers, simulateDiscountScenarios } from '../src/lib/offerMath.ts';
import { buildWhatsAppShareUrl } from '../src/lib/formatters.ts';

test('simulateAllOffers: profitable 10% flat discount', () => {
  const results = simulateAllOffers({
    sellingPrice: 500,
    productCost: 200,
    stock: 20,
    budget: 1000,
    discountPct: 10,
    bundleSize: 2,
    bundleDiscountPct: 10,
    deliveryFeePerOrder: 40,
    limitedTimeDiscountPct: 15,
  });

  const discount = results.find((r) => r.offer_type === 'discount')!;
  assert.equal(discount.effectivePricePerOrder, 450);
  assert.equal(discount.ordersCount, 20);
  assert.equal(discount.projected_revenue, 9000);
  assert.equal(discount.totalProductCost, 4000);
  assert.equal(discount.projected_profit, 4000);
  assert.equal(discount.profit_margin_pct, 44.44);
  assert.equal(discount.is_loss, false);
});

test('simulateAllOffers: BOGO flags loss when 2x cost exceeds selling price', () => {
  const results = simulateAllOffers({
    sellingPrice: 300,
    productCost: 200,
    stock: 10,
    budget: 0,
    discountPct: 10,
    bundleSize: 2,
    bundleDiscountPct: 10,
    deliveryFeePerOrder: 40,
    limitedTimeDiscountPct: 10,
  });

  const bogo = results.find((r) => r.offer_type === 'bogo')!;
  assert.equal(bogo.ordersCount, 5);
  assert.equal(bogo.unitsSold, 10);
  assert.equal(bogo.projected_revenue, 1500);
  assert.equal(bogo.totalProductCost, 2000);
  assert.equal(bogo.projected_profit, -500);
  assert.equal(bogo.is_loss, true);
  assert.ok(bogo.lossReason && bogo.lossReason.includes('exceeds offer price'));
});

test('simulateDiscountScenarios: compares discount tiers and detects loss-making tier', () => {
  const rows = simulateDiscountScenarios({
    sellingPrice: 200,
    productCost: 150,
    expectedQuantity: 10,
    budget: 200,
    customDiscountPct: 12,
  });

  const fivePct = rows.find((r) => r.discountPct === 5)!;
  // 5% off 200 = 190 * 10 = 1900 revenue; cost = 1500 + 200 = 1700; profit = 200
  assert.equal(fivePct.discountedSellingPrice, 190);
  assert.equal(fivePct.revenue, 1900);
  assert.equal(fivePct.totalCost, 1700);
  assert.equal(fivePct.profit, 200);
  assert.equal(fivePct.isProfitable, true);
  assert.equal(fivePct.isLoss, false);

  const thirtyPct = rows.find((r) => r.discountPct === 30)!;
  // 30% off 200 = 140 < 150 cost -> loss-making
  assert.equal(thirtyPct.discountedSellingPrice, 140);
  assert.equal(thirtyPct.revenue, 1400);
  assert.equal(thirtyPct.profit, -300);
  assert.equal(thirtyPct.isProfitable, false);
  assert.equal(thirtyPct.isLoss, true);
});

test('simulateAllOffers: handles zero stock without NaN', () => {
  const results = simulateAllOffers({
    sellingPrice: 400,
    productCost: 150,
    stock: 0,
    budget: 500,
    discountPct: 15,
    bundleSize: 3,
    bundleDiscountPct: 10,
    deliveryFeePerOrder: 50,
    limitedTimeDiscountPct: 20,
  });

  for (const r of results) {
    assert.equal(r.projected_revenue, 0);
    assert.equal(r.projected_profit, -500);
    assert.equal(r.profit_margin_pct, 0);
    assert.equal(r.is_loss, true);
  }
});

test('buildWhatsAppShareUrl: encodes message and prefixes Indian 10-digit numbers', () => {
  const urlNoPhone = buildWhatsAppShareUrl('Fresh cakes 15% off today!');
  assert.equal(urlNoPhone, 'https://wa.me/?text=Fresh%20cakes%2015%25%20off%20today!');

  const urlWithPhone = buildWhatsAppShareUrl('Hi there', '9876543210');
  assert.equal(urlWithPhone, 'https://wa.me/919876543210?text=Hi%20there');
});
