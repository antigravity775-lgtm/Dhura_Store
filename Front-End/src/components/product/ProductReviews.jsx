import React from 'react';
import { useTranslation } from 'react-i18next';
import { Star } from 'lucide-react';
import { MUTED_TEXT } from './pdpStyles';

export function Stars({ value, className = 'h-4 w-4' }) {
  const full = Math.round(Number(value) || 0);
  return (
    <span className="inline-flex items-center gap-0.5" dir="ltr" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={`${className} ${i <= full ? 'fill-gold-600 text-gold-600' : 'text-stone-300 dark:text-stone-600'}`} />
      ))}
    </span>
  );
}

/** Review summary (average + real distribution) and written reviews. */
export default function ProductReviews({ summary, sectionRef }) {
  const { t } = useTranslation();
  const { reviews, hasReviews, count, average, distribution } = summary;

  return (
    <section ref={sectionRef} id="reviews" aria-labelledby="pdp-reviews-title" className="scroll-mt-28">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="pdp-reviews-title" className="text-xl font-extrabold text-stone-900 dark:text-white sm:text-2xl">{t('product.reviews')}</h2>
          <p className={`mt-1 text-sm ${MUTED_TEXT}`}>{t('product.reviewsCount', { count })}</p>
        </div>
      </div>

      <div className="mt-6 grid gap-8 md:grid-cols-[minmax(0,280px)_minmax(0,1fr)] lg:gap-12">
        <div className="flex items-center gap-5 md:flex-col md:items-start">
          <p className="text-5xl font-black tabular-nums text-stone-950 dark:text-white" aria-label={t('product.ratingOutOf', { rating: average.toFixed(1) })}>
            {average.toFixed(1)}
          </p>
          <div className="min-w-0 flex-1 md:w-full">
            <Stars value={average} className="h-5 w-5" />
            {hasReviews && (
              <ul className="mt-3 space-y-1.5" aria-hidden="true">
                {distribution.map(({ stars, count: n }) => (
                  <li key={stars} className="flex items-center gap-2 text-xs tabular-nums text-stone-500 dark:text-stone-400">
                    <span className="w-3 text-center" dir="ltr">{stars}</span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
                      <span className="block h-full rounded-full bg-gold-600" style={{ width: `${(n / reviews.length) * 100}%` }} />
                    </span>
                    <span className="w-5 text-end">{n}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {hasReviews ? (
          <div className="grid gap-px overflow-hidden rounded-2xl bg-stone-200 dark:bg-stone-800 md:grid-cols-2">
            {reviews.map((review) => (
              <article key={review.id} className="bg-site-bg p-5 dark:bg-site-bg-dark">
                <div className="flex items-start justify-between gap-3">
                  <p className="truncate text-sm font-extrabold text-stone-900 dark:text-white">
                    {review.user?.fullName || t('product.customer')}
                  </p>
                  <span aria-label={`${review.rating} / 5`}><Stars value={review.rating} className="h-3.5 w-3.5" /></span>
                </div>
                {review.title && <p className="mt-2 text-sm font-bold text-stone-800 dark:text-stone-200">{review.title}</p>}
                {review.body && <p className="mt-1.5 text-sm leading-7 text-stone-600 dark:text-stone-400">{review.body}</p>}
              </article>
            ))}
          </div>
        ) : (
          <p className={`self-center text-sm ${MUTED_TEXT}`}>{t('product.noWrittenReviews')}</p>
        )}
      </div>
    </section>
  );
}
