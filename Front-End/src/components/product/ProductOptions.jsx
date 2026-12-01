import React from 'react';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import { useFormatDisplayPrice } from '../../context/CurrencyContext';
import { getOptimizedImageUrl } from '../../utils/cloudinaryUrl';
import {
  findRepresentativeVariant,
  getOptionValueState,
  variantEffectivePrice,
} from '../../utils/productDetails';
import { ACCENT_TEXT, FOCUS_RING } from './pdpStyles';

function Chip({ selected, disabled, label, hint, image, onClick, describedBy }) {
  const base =
    `relative inline-flex min-h-10 min-w-10 items-center gap-2 rounded-sm border px-3 py-1.5 text-start text-xs font-semibold transition motion-reduce:transition-none ${FOCUS_RING}`;
  const state = selected
    ? 'border-stone-900 bg-stone-900 text-white dark:border-white dark:bg-white dark:text-stone-900'
    : disabled
      ? 'cursor-not-allowed border-dashed border-stone-300 bg-transparent text-stone-400 dark:border-stone-700 dark:text-stone-600'
      : 'border-stone-300 text-stone-700 hover:border-stone-500 dark:border-stone-600 dark:text-stone-300';
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-disabled={disabled || undefined}
      aria-describedby={describedBy}
      onClick={disabled ? undefined : onClick}
      className={`${base} ${state}`}
    >
      {image ? (
        <span className="h-7 w-7 shrink-0 overflow-hidden rounded-sm bg-white">
          <img src={image} alt="" loading="lazy" decoding="async" width={32} height={32} className="h-full w-full object-cover" />
        </span>
      ) : null}
      <span className="flex min-w-0 flex-col leading-tight">
        <bdi className={disabled && !selected ? 'line-through decoration-stone-400' : ''}>{label}</bdi>
        {hint ? (
          <bdi className={`mt-0.5 text-[10px] font-medium ${selected ? 'opacity-80' : 'text-stone-500 dark:text-stone-400'}`}>{hint}</bdi>
        ) : null}
      </span>
      {selected ? <Check className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
    </button>
  );
}

/**
 * Option picker for structured (cascading) variants and legacy flat variants.
 * Shows what is chosen, what is still needed, and why a value is unavailable.
 */
export default function ProductOptions({
  currency,
  variants,
  optionGroups,
  isCascading,
  optionSelections,
  flatVariantId,
  onSelectOption,
  onSelectFlat,
  onClear,
  getVariantLabel,
  highlight,
  containerRef,
}) {
  const { t } = useTranslation();
  const formatPrice = useFormatDisplayPrice();
  const hasSelection = Object.keys(optionSelections).length > 0;
  const singleGroup = optionGroups.length === 1;

  return (
    <div
      ref={containerRef}
      id="pdp-options"
      className={`scroll-mt-28 space-y-4 rounded-sm transition-shadow motion-reduce:transition-none ${highlight ? 'ring-2 ring-gold-700 ring-offset-8 ring-offset-site-bg dark:ring-gold-300 dark:ring-offset-site-bg-dark' : ''}`}
    >
      {isCascading ? optionGroups.map((group) => {
        const chosen = optionSelections[group.id];
        const headingId = `pdp-opt-${group.id}`;
        // Swatch images only when every value has one, otherwise the row looks uneven.
        const reps = group.values.map((value) => findRepresentativeVariant(variants, optionGroups, optionSelections, group.id, value));
        const showSwatches = reps.every((rep) => rep?.imageUrl);
        return (
          <fieldset key={group.id} className="min-w-0">
            <legend className="mb-2 flex w-full items-baseline justify-between gap-3">
              <span id={headingId} className="text-xs font-extrabold text-stone-900 dark:text-white">
                <bdi>{group.name}</bdi>
                {chosen ? (
                  <bdi className={`ms-2 font-bold ${ACCENT_TEXT}`}>{chosen}</bdi>
                ) : (
                  <span className="ms-2 text-xs font-semibold text-stone-500 dark:text-stone-400">{t('product.required')}</span>
                )}
              </span>
            </legend>
            <div className="flex flex-wrap gap-2" role="group" aria-labelledby={headingId}>
              {group.values.map((value, valueIndex) => {
                const state = getOptionValueState(variants, optionGroups, optionSelections, group.id, value);
                const rep = reps[valueIndex];
                const image = showSwatches ? getOptimizedImageUrl(rep.imageUrl, 96) : null;
                let hint = null;
                if (state.soldOut || (state.impossible && !state.selected)) hint = t('product.outOfStock');
                else if (singleGroup && rep) hint = formatPrice(variantEffectivePrice(rep), currency);
                return (
                  <Chip
                    key={value}
                    label={value}
                    hint={hint}
                    image={image}
                    selected={state.selected}
                    disabled={!state.available && !state.selected}
                    onClick={() => onSelectOption(group.id, value)}
                  />
                );
              })}
            </div>
          </fieldset>
        );
      }) : (
        <fieldset className="min-w-0">
          <legend className="mb-2 text-xs font-extrabold text-stone-900 dark:text-white">{t('product.options')}</legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((variant) => {
              const soldOut = Number(variant.stockQuantity) <= 0;
              return (
                <Chip
                  key={variant.id}
                  label={getVariantLabel(variant)}
                  hint={soldOut ? t('product.outOfStock') : formatPrice(variantEffectivePrice(variant), currency)}
                  image={variant.imageUrl ? getOptimizedImageUrl(variant.imageUrl, 96) : null}
                  selected={flatVariantId === variant.id}
                  disabled={soldOut}
                  onClick={() => onSelectFlat(variant.id)}
                />
              );
            })}
          </div>
        </fieldset>
      )}

      {isCascading && optionGroups.length > 1 && hasSelection ? (
        <button
          type="button"
          onClick={onClear}
          className={`-mt-2 text-xs font-bold text-stone-500 underline underline-offset-4 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white ${FOCUS_RING} rounded`}
        >
          {t('product.clearSelection')}
        </button>
      ) : null}
    </div>
  );
}
