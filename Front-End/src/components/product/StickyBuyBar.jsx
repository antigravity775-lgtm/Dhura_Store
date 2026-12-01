import React from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Heart, ShoppingCart } from 'lucide-react';
import WhatsAppIcon from '../WhatsAppIcon';
import { useFormatDisplayPrice } from '../../context/CurrencyContext';
import { FOCUS_RING } from './pdpStyles';

/**
 * Mobile / tablet purchase dock: favourite · price · add to cart · WhatsApp.
 * Sits above the tab bar via the shared bottom-nav offset token; hidden on desktop.
 */
export default function StickyBuyBar({
  pricing,
  currency,
  quantity,
  ctaState,
  ctaLabel,
  onCta,
  whatsappUrl,
  onWhatsappNudge,
  favActive,
  onToggleFavorite,
}) {
  const { t } = useTranslation();
  const formatPrice = useFormatDisplayPrice();
  const disabled = ctaState === 'unavailable' || ctaState === 'added';
  const total = pricing.finalPrice * quantity;
  const waClass = `flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-[#25D366] text-white transition active:scale-95 ${FOCUS_RING}`;

  return (
    <div
      className="fixed inset-x-0 z-40 border-t border-stone-200 bg-white px-3 py-2.5 dark:border-stone-800 dark:bg-stone-950 lg:hidden"
      style={{ bottom: 'var(--mobile-bottom-nav-offset, var(--mobile-nav-h, 0px))' }}
      data-pdp-sticky
    >
      <div className="mx-auto flex max-w-3xl items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleFavorite}
          aria-pressed={favActive}
          aria-label={favActive ? t('product.removeFromFavorites') : t('product.addToFavorites')}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border ${FOCUS_RING} ${
            favActive
              ? 'border-rose-200 bg-rose-50 text-rose-500'
              : 'border-stone-300 text-stone-600 dark:border-stone-600 dark:text-stone-300'
          }`}
        >
          <Heart className="h-5 w-5" fill={favActive ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>

        <div className="min-w-0 shrink-0 leading-tight">
          <p className="text-[10px] font-medium text-stone-500 dark:text-stone-400">
            {pricing.isFrom && quantity === 1 ? t('product.from') : t('common.total')}
          </p>
          <bdi className="block whitespace-nowrap text-sm font-bold tabular-nums text-gold-700 dark:text-gold-400">
            {formatPrice(total, currency)}
          </bdi>
        </div>

        <button
          type="button"
          onClick={onCta}
          disabled={disabled}
          aria-disabled={disabled}
          className={`flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-sm px-3 text-sm font-bold transition-colors motion-reduce:transition-none ${FOCUS_RING} ${
            ctaState === 'added'
              ? 'bg-emerald-600 text-white'
              : ctaState === 'unavailable'
                ? 'cursor-not-allowed bg-stone-200 text-stone-400 dark:bg-stone-800 dark:text-stone-500'
                : 'bg-stone-900 text-white dark:bg-white dark:text-stone-900'
          }`}
        >
          {ctaState === 'added' ? <Check className="h-4 w-4 shrink-0" aria-hidden="true" /> : ctaState === 'add' ? <ShoppingCart className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
          <span className="truncate">{ctaLabel}</span>
        </button>

        {whatsappUrl ? (
          onWhatsappNudge ? (
            <button type="button" onClick={onWhatsappNudge} aria-label={t('product.whatsappShort')} className={waClass}>
              <WhatsAppIcon className="h-6 w-6" />
            </button>
          ) : (
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label={t('product.orderViaWhatsapp')} className={waClass}>
              <WhatsAppIcon className="h-6 w-6" />
            </a>
          )
        ) : null}
      </div>
    </div>
  );
}
