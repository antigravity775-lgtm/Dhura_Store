import React from 'react';
import { useTranslation } from 'react-i18next';
import { Minus, Plus } from 'lucide-react';
import { FOCUS_RING } from './pdpStyles';

/** Compact stepper limited by real stock (max = stock, or unlimited-ish when stock is not final yet). */
export default function QuantityStepper({ value, max, onChange, disabled }) {
  const { t } = useTranslation();
  const limit = max > 0 ? max : 999;
  const btn =
    `flex h-11 w-11 items-center justify-center text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-30 dark:text-stone-200 dark:hover:bg-stone-800 motion-reduce:transition-none ${FOCUS_RING}`;
  return (
    <div
      role="group"
      aria-label={t('product.quantity')}
      dir="ltr"
      className="inline-flex h-12 items-center overflow-hidden rounded-xl border border-stone-300 bg-white dark:border-stone-700 dark:bg-stone-900"
    >
      <button type="button" className={btn} disabled={disabled || value <= 1} onClick={() => onChange(Math.max(1, value - 1))} aria-label={t('product.decreaseQty')}>
        <Minus className="h-4 w-4" aria-hidden="true" />
      </button>
      <output className="w-10 text-center text-base font-extrabold tabular-nums text-stone-900 dark:text-white" aria-live="polite">{value}</output>
      <button type="button" className={btn} disabled={disabled || value >= limit} onClick={() => onChange(Math.min(limit, value + 1))} aria-label={t('product.increaseQty')}>
        <Plus className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
