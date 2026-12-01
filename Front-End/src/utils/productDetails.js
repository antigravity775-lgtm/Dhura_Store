/**
 * productDetails.js — pure helpers for the product details page.
 *
 * Everything here is framework-free so the pricing / stock / gallery rules can be
 * unit-tested with `node --test` (see productDetails.test.mjs).
 *
 * Business rules (see backend/prisma/schema.prisma, model Product):
 *  - hasVariants = false → Product.price / discountPrice / stockQuantity are authoritative.
 *  - hasVariants = true  → Product.price is a display-only "from" price and
 *    ProductVariant.price / discountPrice / stockQuantity are authoritative.
 */
import {
  findMatchingVariant,
  getVariantSelectionMap,
  isSelectionComplete,
  isValueAvailable,
  pruneInvalidSelections,
} from './variantOptions.js';

const DEFAULT_LOW_STOCK = 5;

const toNumber = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

/** Variants a customer may actually buy (inactive rows are never shown). */
export function getActiveVariants(product) {
  return (product?.variants || []).filter((variant) => variant && variant.isActive !== false);
}

export const variantEffectivePrice = (variant) => {
  const price = toNumber(variant?.price);
  const discount = variant?.discountPrice != null && variant.discountPrice !== ''
    ? toNumber(variant.discountPrice, null)
    : null;
  return discount != null && discount > 0 && discount < price ? discount : price;
};

/** Variants still compatible with the (possibly partial) selection. */
export function getCompatibleVariants(variants, optionSelections = {}) {
  const entries = Object.entries(optionSelections).filter(([, value]) => value);
  if (entries.length === 0) return variants;
  return variants.filter((variant) => {
    const map = getVariantSelectionMap(variant);
    return entries.every(([id, value]) => map[id] === value);
  });
}

/**
 * Price / discount presentation for the current state.
 * `isFrom` is true when a price range is still possible (variants, nothing final chosen yet).
 */
export function computePricing(product, selectedVariant, variants, optionSelections = {}) {
  if (!product) {
    return { price: 0, finalPrice: 0, hasDiscount: false, discountPercent: 0, savings: 0, isFrom: false };
  }

  let price;
  let discount = null;
  let isFrom = false;

  if (selectedVariant) {
    price = toNumber(selectedVariant.price);
    discount = selectedVariant.discountPrice ? toNumber(selectedVariant.discountPrice) : null;
  } else if (product.hasVariants && variants.length > 0) {
    // Show the cheapest purchasable price still reachable with the current partial selection.
    const compatible = getCompatibleVariants(variants, optionSelections);
    const inStock = compatible.filter((variant) => toNumber(variant.stockQuantity) > 0);
    const pool = inStock.length > 0 ? inStock : (compatible.length > 0 ? compatible : variants);
    const cheapest = pool.reduce((best, variant) => (
      variantEffectivePrice(variant) < variantEffectivePrice(best) ? variant : best
    ), pool[0]);
    price = variantEffectivePrice(cheapest);
    const prices = new Set(pool.map(variantEffectivePrice));
    isFrom = prices.size > 1;
  } else {
    price = toNumber(product.price);
    discount = product.discountPrice ? toNumber(product.discountPrice) : null;
  }

  const hasDiscount = discount != null && discount > 0 && discount < price;
  const finalPrice = hasDiscount ? discount : price;
  const discountPercent = hasDiscount && price > 0 ? Math.round(((price - discount) / price) * 100) : 0;
  const savings = hasDiscount ? price - discount : 0;

  return { price, finalPrice, hasDiscount, discountPercent, savings, isFrom };
}

/**
 * Stock presentation. `stock` is the quantity the customer can put in the cart right now
 * (0 while a variant is still to be chosen); `available` says whether anything is purchasable.
 */
export function computeStock(product, selectedVariant, variants, optionSelections = {}) {
  if (!product) return { stock: 0, available: false, low: false, lowThreshold: DEFAULT_LOW_STOCK };
  const lowThreshold = Math.max(1, toNumber(product.lowStockThreshold, DEFAULT_LOW_STOCK));

  if (selectedVariant) {
    const stock = toNumber(selectedVariant.stockQuantity);
    return { stock, available: stock > 0, low: stock > 0 && stock <= lowThreshold, lowThreshold };
  }

  if (product.hasVariants && variants.length > 0) {
    const compatible = getCompatibleVariants(variants, optionSelections);
    const available = compatible.some((variant) => toNumber(variant.stockQuantity) > 0);
    return { stock: 0, available, low: false, lowThreshold };
  }

  const stock = toNumber(product.stockQuantity);
  return { stock, available: stock > 0, low: stock > 0 && stock <= lowThreshold, lowThreshold };
}

/** Option groups the customer still has to choose, in display order. */
export function getMissingGroups(optionGroups, optionSelections) {
  return (optionGroups || []).filter((group) => !optionSelections?.[group.id]);
}

/**
 * Toggle / switch an option value. Selecting the active value clears it, which gives
 * customers a way out of a dead end when sibling groups constrain what is available.
 */
export function applyOptionSelection(variants, optionGroups, current, groupId, value) {
  const next = { ...current };
  if (next[groupId] === value) {
    delete next[groupId];
  } else {
    next[groupId] = value;
  }
  return pruneInvalidSelections(variants, optionGroups, next, { requireInStock: true });
}

/** Auto-select any option group that offers exactly one value. */
export function getAutoSelections(optionGroups = []) {
  const selections = {};
  optionGroups.forEach((group) => {
    if (group.values.length === 1) selections[group.id] = group.values[0];
  });
  return selections;
}

/**
 * State of one option value chip.
 *  - selected   : currently chosen
 *  - available  : purchasable with the other groups' current choices
 *  - soldOut    : exists for this combination but has no stock
 *  - impossible : no such combination exists with the other groups' choices
 */
export function getOptionValueState(variants, optionGroups, optionSelections, groupId, value) {
  const selected = optionSelections[groupId] === value;
  const othersOnly = { ...optionSelections };
  delete othersOnly[groupId];
  const available = isValueAvailable(variants, optionGroups, othersOnly, groupId, value, { requireInStock: true });
  const exists = isValueAvailable(variants, optionGroups, othersOnly, groupId, value, { requireInStock: false });
  return {
    selected,
    available,
    soldOut: !available && exists,
    impossible: !exists,
  };
}

/** The first variant that carries this option value (used for swatch image / price hint). */
export function findRepresentativeVariant(variants, optionGroups, optionSelections, groupId, value) {
  const base = { ...optionSelections };
  delete base[groupId];
  const wanted = { ...base, [groupId]: value };
  const pool = getCompatibleVariants(variants, wanted);
  return pool.find((variant) => toNumber(variant.stockQuantity) > 0) || pool[0] || null;
}

/**
 * Ordered gallery entries built only from real product media.
 * Variant-only images are appended (never duplicated) so the order stays stable;
 * selecting a variant jumps to its image instead of reshuffling the gallery.
 */
export function buildGalleryImages(product, variants = []) {
  if (!product) return [];
  const entries = [];
  const seen = new Set();
  const push = (url, alt) => {
    if (!url || typeof url !== 'string' || seen.has(url)) return;
    seen.add(url);
    entries.push({ url, alt: alt || '' });
  };

  const sorted = [...(product.images || [])]
    .filter((image) => image?.url)
    .sort((a, b) => {
      if (a.isPrimary && !b.isPrimary) return -1;
      if (!a.isPrimary && b.isPrimary) return 1;
      return toNumber(a.sortOrder) - toNumber(b.sortOrder);
    });
  sorted.forEach((image) => push(image.url, image.altText));

  if (entries.length === 0) push(product.imageUrl || product.mainImageUrl);

  variants.forEach((variant) => push(variant?.imageUrl));
  return entries;
}

export function findGalleryIndex(gallery, url) {
  if (!url) return -1;
  return gallery.findIndex((entry) => entry.url === url);
}

/** Merge product-level + selected-variant attributes for the specifications list. */
export function buildDisplaySpecs(product, selectedVariant, fallbackName) {
  const map = new Map();

  const upsert = (attr) => {
    if (!attr || attr.value == null || attr.value === '') return;
    const key = attr.categoryAttributeId || attr.categoryAttribute?.id || attr.id;
    if (!key) return;
    map.set(String(key), {
      id: attr.id || key,
      categoryAttributeId: key,
      name: attr.categoryAttribute?.name || fallbackName,
      value: attr.value,
      type: attr.categoryAttribute?.type,
      scope: attr.categoryAttribute?.scope,
    });
  };

  (product?.attributes || []).forEach((attr) => {
    if (attr.categoryAttribute?.scope === 'VARIANT') return;
    upsert(attr);
  });

  (selectedVariant?.attributes || []).forEach((attr) => {
    if (attr.categoryAttribute?.scope === 'PRODUCT') return;
    upsert(attr);
  });

  return [...map.values()];
}

export function formatSpecDisplayValue({ value, type }, t) {
  if (type === 'BOOLEAN') {
    return value === 'true' || value === '1' || value === true ? t('product.yes') : t('product.no');
  }
  if (type === 'MULTI_SELECT') {
    return String(value || '').split(',').map((part) => part.trim()).filter(Boolean).join('، ');
  }
  return value;
}

/** Rating summary from real reviews (falls back to API aggregates when reviews are not loaded). */
export function summarizeReviews(product) {
  const reviews = product?.reviews || [];
  const hasReviews = reviews.length > 0;
  const count = hasReviews ? reviews.length : toNumber(product?.reviewCount);
  const average = hasReviews
    ? reviews.reduce((sum, review) => sum + toNumber(review.rating), 0) / reviews.length
    : toNumber(product?.rating);
  const distribution = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: reviews.filter((review) => Math.round(toNumber(review.rating)) === stars).length,
  }));
  const showRating = hasReviews || toNumber(product?.rating) > 0 || toNumber(product?.reviewCount) > 0;
  return { reviews, hasReviews, count, average, distribution, showRating };
}

/** Pick the first in-stock variant (legacy flat variants), else the first one. */
export function pickDefaultFlatVariant(variants) {
  return variants.find((variant) => toNumber(variant.stockQuantity) > 0) || variants[0] || null;
}

export { findMatchingVariant, isSelectionComplete };
