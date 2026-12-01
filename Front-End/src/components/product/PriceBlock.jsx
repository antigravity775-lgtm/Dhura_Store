import React from 'react';
import { useTranslation } from 'react-i18next';
import { useFormatDisplayPrice } from '../../context/CurrencyContext';
import { MUTED_TEXT } from './pdpStyles';

/** Current price, original price and real savings (marketplace-style coral price). */
export default function PriceBlock({ pricing, currency }) {
  const { t } = useTranslation();
  const formatPrice = useFormatDisplayPrice();
  const { finalPrice, price, hasDiscount, discountPercent, savings, isFrom } = pricing;

  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        {isFrom && <span className={`text-xs font-bold ${MUTED_TEXT}`}>{t('product.from')}</span>}
        <bdi className="text-2xl font-extrabold tabular-nums tracking-tight text-site-sale dark:text-site-sale-dark sm:text-3xl">
          {formatPrice(finalPrice, currency)}
        </bdi>
        {hasDiscount && (
          <bdi className="text-sm tabular-nums text-stone-400 line-through">{formatPrice(price, currency)}</bdi>
        )}
      </div>
      {hasDiscount && (
        <p className="mt-1 text-xs font-semibold text-site-sale dark:text-site-sale-dark">
          {t('product.save')} <bdi>{formatPrice(savings, currency)}</bdi> (<bdi dir="ltr">{discountPercent}%</bdi>)
        </p>
      )}
    </div>
  );
}
