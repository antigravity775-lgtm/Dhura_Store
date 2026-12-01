// Run with: node --test src/utils/productDetails.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyOptionSelection,
  buildGalleryImages,
  computePricing,
  computeStock,
  getActiveVariants,
  getAutoSelections,
  getOptionValueState,
  summarizeReviews,
} from './productDetails.js';
import { buildOptionGroups, findMatchingVariant } from './variantOptions.js';

const attr = (id, name, value) => ({ categoryAttributeId: id, value, categoryAttribute: { id, name, scope: 'VARIANT' } });
const variant = (id, size, conc, price, stock, extra = {}) => ({
  id, price, stockQuantity: stock, isActive: true,
  attributes: [attr('size', 'Size', size), attr('conc', 'Type', conc)], ...extra,
});

const product = {
  id: 'p1', hasVariants: true, price: 100, stockQuantity: 9, lowStockThreshold: 5,
  variants: [
    variant('v1', '50ml', 'EDT', 100, 4),
    variant('v2', '100ml', 'EDT', 180, 0),
    variant('v3', '100ml', 'EDP', 220, 3, { discountPrice: 200, imageUrl: 'https://x/v3.jpg' }),
    variant('v4', '30ml', 'EDP', 70, 5, { isActive: false }),
  ],
};
const variants = getActiveVariants(product);
const groups = buildOptionGroups([], variants);

test('inactive variants are never offered', () => {
  assert.equal(variants.length, 3);
  assert.ok(!groups.find((g) => g.id === 'size').values.includes('30ml'));
});

test('"from" price is the cheapest purchasable variant until a selection is complete', () => {
  const p = computePricing(product, null, variants, {});
  assert.equal(p.finalPrice, 100);
  assert.equal(p.isFrom, true);
  const narrowed = computePricing(product, null, variants, { conc: 'EDP' });
  assert.equal(narrowed.finalPrice, 200);
  assert.equal(narrowed.isFrom, false);
});

test('selected variant drives price, discount and savings', () => {
  const v3 = findMatchingVariant(variants, { size: '100ml', conc: 'EDP' }, groups);
  const p = computePricing(product, v3, variants, {});
  assert.equal(p.price, 220);
  assert.equal(p.finalPrice, 200);
  assert.equal(p.discountPercent, 9);
  assert.equal(p.savings, 20);
});

test('stock: variant stock is authoritative, low-stock flag uses threshold', () => {
  const v3 = variants[2];
  assert.deepEqual(
    (({ stock, available, low }) => ({ stock, available, low }))(computeStock(product, v3, variants, {})),
    { stock: 3, available: true, low: true },
  );
  const none = computeStock(product, variants[1], variants, {});
  assert.equal(none.available, false);
  const pre = computeStock(product, null, variants, {});
  assert.equal(pre.stock, 0);
  assert.equal(pre.available, true);
});

test('simple product uses product-level price and stock', () => {
  const simple = { id: 's', hasVariants: false, price: 50, discountPrice: 40, stockQuantity: 2 };
  const p = computePricing(simple, null, [], {});
  assert.equal(p.finalPrice, 40);
  assert.equal(p.discountPercent, 20);
  assert.equal(computeStock(simple, null, [], {}).low, true);
});

test('option states distinguish available, sold out and impossible', () => {
  const sel = { size: '100ml' };
  assert.equal(getOptionValueState(variants, groups, sel, 'conc', 'EDP').available, true);
  assert.equal(getOptionValueState(variants, groups, sel, 'conc', 'EDT').soldOut, true);
  assert.equal(getOptionValueState(variants, groups, { size: '50ml' }, 'conc', 'EDP').impossible, true);
});

test('selecting a value toggles it and prunes incompatible choices; no invalid combination remains', () => {
  let sel = applyOptionSelection(variants, groups, {}, 'size', '100ml');
  sel = applyOptionSelection(variants, groups, sel, 'conc', 'EDP');
  assert.deepEqual(sel, { size: '100ml', conc: 'EDP' });
  assert.ok(findMatchingVariant(variants, sel, groups));
  sel = applyOptionSelection(variants, groups, sel, 'conc', 'EDP');
  assert.deepEqual(sel, { size: '100ml' });
});

test('single-value groups are auto-selected', () => {
  const g = [{ id: 'a', values: ['only'] }, { id: 'b', values: ['x', 'y'] }];
  assert.deepEqual(getAutoSelections(g), { a: 'only' });
});

test('gallery: primary first, deduped, variant-only images appended, no invented fallback', () => {
  const g = buildGalleryImages(
    { images: [{ url: 'b', sortOrder: 1 }, { url: 'a', sortOrder: 5, isPrimary: true }, { url: 'b', sortOrder: 2 }] },
    [{ imageUrl: 'v' }, { imageUrl: 'a' }],
  );
  assert.deepEqual(g.map((e) => e.url), ['a', 'b', 'v']);
  assert.deepEqual(buildGalleryImages({ images: [] }, []), []);
  assert.deepEqual(buildGalleryImages({ imageUrl: 'm' }, []).map((e) => e.url), ['m']);
});

test('review summary uses real reviews', () => {
  const s = summarizeReviews({ reviews: [{ rating: 5 }, { rating: 4 }, { rating: 5 }] });
  assert.equal(s.count, 3);
  assert.equal(s.distribution[0].count, 2);
  assert.equal(summarizeReviews({}).showRating, false);
});
