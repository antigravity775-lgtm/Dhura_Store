import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  buildOptionGroups,
  hasStructuredVariantAttributes,
} from '../utils/variantOptions';
import {
  applyOptionSelection,
  computePricing,
  computeStock,
  findMatchingVariant,
  getActiveVariants,
  getAutoSelections,
  getMissingGroups,
  isSelectionComplete,
  pickDefaultFlatVariant,
} from '../utils/productDetails';

/**
 * Owns variant / option state for the product page so the page component only deals with layout.
 *
 * Structured variants (category attributes) use cascading option groups; legacy variants without
 * attributes fall back to a flat list. Invalid combinations can never be selected.
 */
export function useProductSelection(product, resetKey) {
  const [optionSelections, setOptionSelections] = useState({});
  const [flatVariantId, setFlatVariantId] = useState(null);

  const variants = useMemo(() => getActiveVariants(product), [product]);
  const hasVariants = Boolean(product?.hasVariants && variants.length > 0);

  const optionGroups = useMemo(() => {
    if (!hasVariants || !hasStructuredVariantAttributes(variants)) return [];
    return buildOptionGroups([], variants);
  }, [hasVariants, variants]);

  const isCascading = optionGroups.length > 0;

  // Reset (and apply sensible defaults) whenever the product changes.
  useEffect(() => {
    if (!product?.id) return;
    if (isCascading) {
      setOptionSelections(getAutoSelections(optionGroups));
      setFlatVariantId(null);
    } else if (hasVariants) {
      setOptionSelections({});
      setFlatVariantId(pickDefaultFlatVariant(variants)?.id ?? null);
    } else {
      setOptionSelections({});
      setFlatVariantId(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id, resetKey]);

  const selectedVariant = useMemo(() => {
    if (!hasVariants) return null;
    if (isCascading) return findMatchingVariant(variants, optionSelections, optionGroups);
    return variants.find((variant) => variant.id === flatVariantId) || null;
  }, [hasVariants, isCascading, variants, optionSelections, optionGroups, flatVariantId]);

  const selectionComplete = isCascading
    ? isSelectionComplete(optionGroups, optionSelections)
    : Boolean(!hasVariants || selectedVariant);

  const missingGroups = useMemo(
    () => (isCascading ? getMissingGroups(optionGroups, optionSelections) : []),
    [isCascading, optionGroups, optionSelections],
  );

  const pricing = useMemo(
    () => computePricing(product, selectedVariant, variants, optionSelections),
    [product, selectedVariant, variants, optionSelections],
  );

  const stockInfo = useMemo(
    () => computeStock(product, selectedVariant, variants, optionSelections),
    [product, selectedVariant, variants, optionSelections],
  );

  const selectOption = useCallback((groupId, value) => {
    setOptionSelections((current) => applyOptionSelection(variants, optionGroups, current, groupId, value));
  }, [variants, optionGroups]);

  const selectFlatVariant = useCallback((variantId) => setFlatVariantId(variantId), []);
  const clearSelections = useCallback(() => setOptionSelections(getAutoSelections(optionGroups)), [optionGroups]);

  return {
    variants,
    hasVariants,
    optionGroups,
    isCascading,
    optionSelections,
    selectedVariant,
    selectionComplete,
    missingGroups,
    pricing,
    stockInfo,
    selectOption,
    selectFlatVariant,
    clearSelections,
    flatVariantId,
  };
}
