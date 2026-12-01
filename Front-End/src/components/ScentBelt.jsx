/**
 * ScentBelt — صف أفقي للروائح (يدعم نمط Shein)
 */

import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, Sparkles } from 'lucide-react';
import { getOptimizedImageUrl, getResponsiveCloudinarySources, IMAGE_WIDTHS } from '../utils/cloudinaryUrl';

const HOME_SCENT_LIMIT = 10;
const SKELETON_COUNT = 8;

function BeltItemSkeleton({ marketplace }) {
  return (
    <div className={`flex flex-col items-center gap-1 flex-shrink-0 ${marketplace ? 'w-[18%] min-w-[64px]' : 'w-[72px] sm:w-[80px]'}`}>
      <div className={`w-full skeleton-shimmer ${marketplace ? 'aspect-square rounded-full' : 'w-14 h-14 sm:w-[60px] sm:h-[60px] rounded-2xl'}`} />
      <div className="h-2 w-10 rounded skeleton-shimmer" />
    </div>
  );
}

const ScentBeltItem = React.memo(({ scent, marketplace }) => {
  const navigate = useNavigate();
  const { name, slug, imageUrl } = scent;
  const href = `/scents/${slug}`;

  if (marketplace) {
    return (
      <button
        type="button"
        onClick={() => navigate(href)}
        className="flex flex-col items-center gap-1 min-h-[44px] w-[18%] min-w-[64px] max-w-[76px] focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/40 rounded-lg"
        aria-label={`تصفح عطور ${name}`}
      >
        <div className="w-full aspect-square rounded-full overflow-hidden bg-stone-100 dark:bg-stone-800 ring-1 ring-stone-200/80 dark:ring-stone-700/80">
          {imageUrl ? (
            <img
              src={getOptimizedImageUrl(imageUrl, IMAGE_WIDTHS.THUMBNAIL)}
              alt=""
              loading="lazy"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-stone-400" aria-hidden="true" />
            </div>
          )}
        </div>
        <span className="text-[10px] font-semibold text-stone-800 dark:text-stone-200 text-center leading-tight line-clamp-2 w-full">
          {name}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => navigate(href)}
      className="group flex flex-col items-center gap-1.5 flex-shrink-0 w-[72px] sm:w-[80px] focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/50 rounded-lg"
      aria-label={`تصفح عطور ${name}`}
    >
      <div className="relative w-14 h-14 sm:w-[60px] sm:h-[60px] rounded-2xl overflow-hidden bg-gradient-to-br from-gold-50 to-amber-50 dark:from-gold-900/20 dark:to-slate-800 border border-slate-200/80 dark:border-slate-700 shadow-sm group-hover:shadow-md transition-all group-active:scale-95 flex items-center justify-center">
        {imageUrl ? (
          <img
            src={getOptimizedImageUrl(imageUrl, IMAGE_WIDTHS.THUMBNAIL)}
            alt=""
            loading="lazy"
            className="w-full h-full object-cover"
          />
        ) : (
          <Sparkles className="w-5 h-5 text-gold-500/70" aria-hidden="true" />
        )}
      </div>
      <span className="text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-slate-300 text-center leading-tight line-clamp-2 w-full">
        {name}
      </span>
    </button>
  );
});

ScentBeltItem.displayName = 'ScentBeltItem';


/* ── Premium "arch" cards (home page, variant="marketplace") ─────────────────────────── */

// Warm, perfume-house tones used only when a scent has no photo (never an invented image).
const FALLBACK_TONES = [
  'from-amber-800 via-amber-900 to-stone-950',
  'from-rose-800 via-rose-900 to-stone-950',
  'from-stone-600 via-stone-800 to-stone-950',
  'from-emerald-800 via-emerald-950 to-stone-950',
  'from-violet-800 via-violet-950 to-stone-950',
  'from-orange-700 via-orange-900 to-stone-950',
];

function toneFor(name = '') {
  let h = 0;
  for (let i = 0; i < name.length; i += 1) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return FALLBACK_TONES[h % FALLBACK_TONES.length];
}

const ARCH_SIZES = '(max-width: 640px) 112px, (max-width: 1024px) 136px, 156px';

function ArchSkeleton() {
  return (
    <div className="w-[112px] flex-shrink-0 sm:w-[136px] lg:w-[156px]">
      <div className="skeleton-shimmer aspect-[3/4] w-full rounded-t-full rounded-b-2xl" />
      <div className="mx-auto mt-2 h-2.5 w-14 rounded skeleton-shimmer" />
    </div>
  );
}

const ScentArchCard = React.memo(({ scent }) => {
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const { name, slug, imageUrl, productsCount } = scent;
  const hasImage = imageUrl && !failed;
  const sources = hasImage
    ? getResponsiveCloudinarySources(imageUrl, { widths: [240, 360, 480], sizes: ARCH_SIZES, fallbackWidth: 360 })
    : null;

  return (
    <button
      type="button"
      onClick={() => navigate(`/scents/${slug}`)}
      aria-label={`تصفح عطور ${name}`}
      className="group relative flex w-[112px] flex-shrink-0 snap-start flex-col items-center text-center focus:outline-none sm:w-[136px] lg:w-[156px]"
    >
      <span className="relative block aspect-[3/4] w-full overflow-hidden rounded-t-full rounded-b-2xl bg-stone-200 shadow-[0_6px_18px_-8px_rgba(60,40,10,0.5)] ring-1 ring-gold-400/40 transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_14px_26px_-10px_rgba(60,40,10,0.6)] group-hover:ring-gold-400 group-active:scale-[0.97] group-focus-visible:ring-2 group-focus-visible:ring-gold-500 motion-reduce:transition-none dark:bg-stone-800 dark:ring-gold-300/30">
        {hasImage ? (
          <img
            src={sources.src}
            srcSet={sources.srcSet}
            sizes={sources.sizes}
            alt=""
            loading="lazy"
            decoding="async"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 group-hover:scale-110 motion-reduce:transition-none ${loaded ? 'scale-100 opacity-100 blur-0' : 'scale-105 opacity-0 blur-sm'}`}
          />
        ) : (
          <span className={`absolute inset-0 flex items-center justify-center bg-gradient-to-b ${toneFor(name)}`}>
            <Sparkles className="h-6 w-6 text-gold-200/80" aria-hidden="true" />
          </span>
        )}

        {/* Readability scrim + soft gold glow at the base */}
        <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" aria-hidden="true" />
        <span className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-gold-500/25 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" aria-hidden="true" />
        {/* Light sweep */}
        <span className="pointer-events-none absolute inset-y-0 -start-1/2 w-1/3 -skew-x-12 bg-white/25 opacity-0 blur-md transition-all duration-700 group-hover:start-[130%] group-hover:opacity-100 motion-reduce:hidden" aria-hidden="true" />

        {/* Name over the image */}
        <span className="absolute inset-x-0 bottom-0 px-1.5 pb-2.5">
          <span className="block text-[12px] font-extrabold leading-tight text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)] line-clamp-2 sm:text-[13px]">
            {name}
          </span>
          {productsCount > 0 && (
            <span className="mt-0.5 block text-[10px] font-semibold text-gold-200/90">{productsCount} منتج</span>
          )}
        </span>
      </span>
    </button>
  );
});
ScentArchCard.displayName = 'ScentArchCard';

function PremiumScentBelt({ scents, isLoading, title, limit }) {
  const visible = scents.slice(0, limit);
  return (
    <section id="scents-section" className="mb-4 sm:mb-6" aria-label={title}>
      <div className="mb-3 flex items-end justify-between gap-3 px-0.5">
        <div className="min-w-0">
          <span className="mb-1 flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-gold-700 dark:text-gold-300">
            <span className="h-px w-5 bg-gold-500/70" aria-hidden="true" />
            <Sparkles className="h-3 w-3" aria-hidden="true" />
          </span>
          <h2 className="truncate text-base font-extrabold text-stone-900 dark:text-white sm:text-lg">{title}</h2>
        </div>
        <Link
          to="/scents"
          className="inline-flex min-h-[44px] flex-shrink-0 items-center gap-0.5 rounded-full px-1 text-[11px] font-bold text-stone-600 transition-colors hover:text-gold-700 dark:text-stone-300 dark:hover:text-gold-300 sm:text-xs"
        >
          عرض الكل
          <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-0 ltr:rotate-180" aria-hidden="true" />
        </Link>
      </div>

      <div
        className="-mx-3 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-3 px-3 pb-4 pt-1 scrollbar-hide sm:mx-0 sm:gap-4 sm:px-0 sm:scroll-px-0"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {isLoading
          ? Array.from({ length: SKELETON_COUNT }).map((_, i) => <ArchSkeleton key={`arch-skel-${i}`} />)
          : visible.map((scent) => <ScentArchCard key={scent.id} scent={scent} />)}
      </div>
    </section>
  );
}

const ScentBelt = React.memo(({
  scents = [],
  isLoading = false,
  limit = HOME_SCENT_LIMIT,
  title = 'اختر رائحتك المفضلة',
  variant = 'default',
}) => {
  const scrollRef = useRef(null);
  const visible = scents.slice(0, limit);
  const marketplace = variant === 'marketplace';

  if (!isLoading && scents.length === 0) return null;

  if (marketplace) return <PremiumScentBelt scents={scents} isLoading={isLoading} title={title} limit={limit} />;

  return (
    <section id="scents-section" className="mb-3 sm:mb-4">
      <div className="flex items-center justify-between mb-2 px-0.5">
        <h2 className="text-sm sm:text-base font-extrabold text-stone-900 dark:text-white truncate">
          {title}
        </h2>
        <Link
          to="/scents"
          className="inline-flex items-center gap-0.5 min-h-[44px] min-w-[44px] px-1 text-[11px] sm:text-xs font-bold text-stone-600 dark:text-stone-300 hover:text-site-sale transition-colors flex-shrink-0"
        >
          عرض الكل
          <ChevronLeft className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div
        ref={scrollRef}
        className={`flex overflow-x-auto scrollbar-hide pb-0.5 snap-x snap-mandatory ${
          marketplace ? 'gap-2 justify-between sm:justify-start' : 'gap-3 sm:gap-4 -mx-1 px-1'
        }`}
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {isLoading
          ? Array.from({ length: SKELETON_COUNT }).map((_, i) => (
              <BeltItemSkeleton key={`scent-skel-${i}`} marketplace={marketplace} />
            ))
          : visible.map((scent) => (
              <div key={scent.id} className="snap-start flex-shrink-0">
                <ScentBeltItem scent={scent} marketplace={marketplace} />
              </div>
            ))}
      </div>
    </section>
  );
});

ScentBelt.displayName = 'ScentBelt';
export default ScentBelt;
