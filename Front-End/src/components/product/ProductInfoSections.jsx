import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown } from 'lucide-react';
import { formatSpecDisplayValue } from '../../utils/productDetails';
import { FOCUS_RING, MUTED_TEXT } from './pdpStyles';

function Section({ title, defaultOpen = false, children }) {
  return (
    <details open={defaultOpen} className="group border-b border-stone-200 dark:border-stone-800">
      <summary className={`flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-sm font-extrabold text-stone-900 marker:hidden dark:text-white [&::-webkit-details-marker]:hidden ${FOCUS_RING} rounded`}>
        <h2 className="text-sm font-extrabold">{title}</h2>
        <ChevronDown className="h-5 w-5 shrink-0 text-stone-500 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
      </summary>
      <div className="pb-6">{children}</div>
    </details>
  );
}

/** Description, specifications and shipping as native disclosures: content always stays in the DOM for SEO. */
export default function ProductInfoSections({ description, specs, sku, shippingText }) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const long = description.length > 420 || (description.match(/\n/g) || []).length >= 6;

  const specRows = [...specs];
  if (sku) specRows.push({ id: 'sku', name: t('product.sku'), value: sku, type: 'TEXT', plain: true });

  return (
    <div className="border-t border-stone-200 dark:border-stone-800">
      {description && (
        <Section title={t('product.description')} defaultOpen>
          <p className={`whitespace-pre-line text-[15px] leading-8 text-stone-700 dark:text-stone-300 ${long && !expanded ? 'line-clamp-6' : ''}`}>
            {description}
          </p>
          {long && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              className={`mt-2 min-h-10 text-sm font-extrabold text-stone-900 underline underline-offset-4 dark:text-white ${FOCUS_RING} rounded`}
            >
              {expanded ? t('product.showLess') : t('product.showMore')}
            </button>
          )}
        </Section>
      )}

      {specRows.length > 0 && (
        <Section title={t('product.specs')} defaultOpen={!description}>
          <dl className="divide-y divide-stone-200/80 text-sm dark:divide-stone-800">
            {specRows.map((row) => (
              <div key={row.id} className="grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)] gap-4 py-3">
                <dt className={MUTED_TEXT}>{row.name}</dt>
                <dd className="break-words font-bold text-stone-900 dark:text-stone-100" dir="auto">
                  {row.plain ? row.value : formatSpecDisplayValue(row, t)}
                </dd>
              </div>
            ))}
          </dl>
        </Section>
      )}

      {shippingText && (
        <Section title={t('product.shipping')}>
          <p className="text-[15px] leading-8 text-stone-700 dark:text-stone-300">{shippingText}</p>
        </Section>
      )}
    </div>
  );
}
