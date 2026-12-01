import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, ZoomIn, ImageOff } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { IMAGE_WIDTHS } from '../../utils/cloudinaryUrl';
import { FOCUS_RING } from './pdpStyles';
import { useImageFallback } from './useImageFallback';
import { centerChildInContainer } from './scrollUtils';
import ProductLightbox from './ProductLightbox';

const STAGE_WIDTHS = [480, 720, 960, 1280, 1600];
const STAGE_SIZES = '(max-width: 1023px) 100vw, 56vw';

/**
 * Scroll-snap gallery. Native scrolling gives buttery swipe on touch and works in RTL out of the box;
 * thumbnails, arrows, counter and the lightbox all drive the same active index.
 *
 * Product photos use object-contain + multiply on a warm stage: bottles are never cropped and
 * white photo backdrops melt into the stage instead of looking like boxed rectangles.
 */
export default function ProductGallery({
  images,
  activeIndex,
  onIndexChange,
  title,
  isRtl,
  badge,
  overlay,
  resetKey,
}) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const scrollerRef = useRef(null);
  const thumbsRef = useRef(null);
  const thumbRefs = useRef([]);
  const rafRef = useRef(0);
  const lockRef = useRef({ target: null, timer: 0 });
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const { markFailed, getLevel, getSources, getThumb } = useImageFallback(resetKey);

  const count = images.length;
  const safeIndex = Math.min(Math.max(activeIndex, 0), Math.max(count - 1, 0));
  const multiple = count > 1;

  const indexFromScroll = useCallback(() => {
    const node = scrollerRef.current;
    if (!node || !node.clientWidth) return 0;
    return Math.round(Math.abs(node.scrollLeft) / node.clientWidth);
  }, []);

  const scrollToIndex = useCallback((index, instant) => {
    const node = scrollerRef.current;
    if (!node) return;
    const lock = lockRef.current;
    window.clearTimeout(lock.timer);
    lock.target = index;
    lock.timer = window.setTimeout(() => { lock.target = null; }, 700);
    node.scrollTo({
      left: (isRtl ? -1 : 1) * index * node.clientWidth,
      behavior: instant || reducedMotion ? 'auto' : 'smooth',
    });
  }, [isRtl, reducedMotion]);

  // Reflect external index changes (thumbnail click, variant selection, lightbox, keyboard).
  useEffect(() => {
    if (!scrollerRef.current) return;
    if (indexFromScroll() !== safeIndex) scrollToIndex(safeIndex, false);
  }, [safeIndex, indexFromScroll, scrollToIndex]);

  // New product: jump to the first image without animation.
  useEffect(() => {
    scrollToIndex(0, true);
  }, [resetKey, scrollToIndex]);

  // Keep slides aligned when the viewport (or direction) changes.
  useEffect(() => {
    const onResize = () => scrollToIndex(safeIndex, true);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [safeIndex, scrollToIndex]);

  useEffect(() => () => {
    window.cancelAnimationFrame(rafRef.current);
    window.clearTimeout(lockRef.current.timer);
  }, []);

  const handleScroll = () => {
    window.cancelAnimationFrame(rafRef.current);
    rafRef.current = window.requestAnimationFrame(() => {
      const next = indexFromScroll();
      const lock = lockRef.current;
      if (lock.target != null) {
        if (next !== lock.target) return;
        lock.target = null;
      }
      if (next !== safeIndex && next >= 0 && next < count) onIndexChange(next);
    });
  };

  // Keep the active thumbnail in view (horizontal on mobile/tablet, vertical rail on desktop).
  useEffect(() => {
    const rail = thumbsRef.current;
    if (!rail) return;
    centerChildInContainer(rail, thumbRefs.current[safeIndex], 'x', reducedMotion);
  }, [safeIndex, reducedMotion]);

  const closeLightbox = useCallback(() => setLightboxOpen(false), []);

  const step = (direction) => onIndexChange((safeIndex + direction + count) % count);

  const onKeyDown = (event) => {
    if (!multiple) return;
    if (event.key === 'ArrowRight') { event.preventDefault(); step(isRtl ? -1 : 1); }
    else if (event.key === 'ArrowLeft') { event.preventDefault(); step(isRtl ? 1 : -1); }
    else if (event.key === 'Home') { event.preventDefault(); onIndexChange(0); }
    else if (event.key === 'End') { event.preventDefault(); onIndexChange(count - 1); }
  };

  const PrevIcon = isRtl ? ChevronRight : ChevronLeft;
  const NextIcon = isRtl ? ChevronLeft : ChevronRight;

  const arrowClass =
    `absolute top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-stone-800 shadow-[0_2px_14px_rgba(30,20,10,0.18)] transition hover:bg-white motion-reduce:transition-none sm:flex ${FOCUS_RING}`;

  return (
    <div data-pdp-gallery>
      <div className="min-w-0">
        <div
          className="group/stage relative overflow-hidden bg-white dark:bg-stone-900"
          role="region"
          aria-roledescription="carousel"
          aria-label={title}
          onKeyDown={onKeyDown}
        >
          {count === 0 ? (
            <div className="flex aspect-[4/5] w-full items-center justify-center text-stone-400 sm:aspect-square">
              <ImageOff className="h-14 w-14" aria-hidden="true" />
            </div>
          ) : (
            <div
              ref={scrollerRef}
              onScroll={handleScroll}
              className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              tabIndex={multiple ? 0 : -1}
              aria-live="polite"
            >
              {images.map((entry, index) => {
                const level = getLevel(entry.url);
                const isFirst = index === 0;
                const sources = getSources(entry.url, {
                  widths: STAGE_WIDTHS,
                  sizes: STAGE_SIZES,
                  fallbackWidth: IMAGE_WIDTHS.DETAIL,
                });
                return (
                  <div
                    key={entry.url}
                    role="group"
                    aria-roledescription="slide"
                    aria-label={t('product.imageOf', { n: index + 1, total: count })}
                    aria-hidden={index !== safeIndex}
                    className="w-full shrink-0 snap-center snap-always"
                  >
                    <button
                      type="button"
                      tabIndex={index === safeIndex ? 0 : -1}
                      onClick={() => setLightboxOpen(true)}
                      aria-label={`${title} — ${t('product.viewFullscreen')}`}
                      className={`relative block aspect-[4/5] w-full cursor-zoom-in overflow-hidden sm:aspect-square ${FOCUS_RING}`}
                    >
                      {level >= 2 ? (
                        <span className="flex h-full w-full items-center justify-center text-stone-400">
                          <ImageOff className="h-14 w-14" aria-hidden="true" />
                        </span>
                      ) : (
                        <img
                          src={sources.src}
                          srcSet={sources.srcSet}
                          sizes={sources.sizes}
                          alt={entry.alt || title}
                          width={1200}
                          height={1200}
                          decoding={isFirst ? 'sync' : 'async'}
                          loading={isFirst ? 'eager' : 'lazy'}
                          fetchPriority={isFirst ? 'high' : 'auto'}
                          draggable="false"
                          onError={() => markFailed(entry.url)}
                          className="h-full w-full select-none object-cover object-center"
                        />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {overlay}
          {badge}

          {count > 0 && (
            <span className="pointer-events-none absolute bottom-3 start-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white shadow-sm ring-1 ring-white/20" aria-hidden="true">
              <ZoomIn className="h-4 w-4" />
            </span>
          )}

          {multiple && (
            <>
              <button type="button" onClick={() => step(-1)} className={`${arrowClass} start-3`} aria-label={t('product.previousImage')}>
                <PrevIcon className="h-5 w-5" aria-hidden="true" />
              </button>
              <button type="button" onClick={() => step(1)} className={`${arrowClass} end-3`} aria-label={t('product.nextImage')}>
                <NextIcon className="h-5 w-5" aria-hidden="true" />
              </button>
              <div
                className="absolute bottom-3 start-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full bg-black/60 px-2 py-1 shadow-md ring-1 ring-white/25 backdrop-blur-[2px] rtl:translate-x-1/2"
                role="tablist"
                aria-label={t('product.thumbnails')}
              >
                {images.map((entry, index) => (
                  <button
                    key={entry.url}
                    type="button"
                    role="tab"
                    aria-selected={index === safeIndex}
                    onClick={() => onIndexChange(index)}
                    aria-label={t('product.imageOf', { n: index + 1, total: count })}
                    className="flex min-h-[24px] min-w-[20px] items-center justify-center"
                  >
                    <span className={`rounded-full transition-all duration-200 ${index === safeIndex ? 'h-2 w-5 bg-white shadow-sm' : 'h-2 w-2 bg-white/55 hover:bg-white/80'}`} />
                  </button>
                ))}
              </div>
              <span
                dir="ltr"
                className="pointer-events-none absolute bottom-3 end-3 z-10 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-extrabold tabular-nums text-white shadow-md ring-1 ring-white/20"
                aria-hidden="true"
              >
                {safeIndex + 1} / {count}
              </span>
            </>
          )}
        </div>
      </div>

      {multiple && (
        <div
          ref={thumbsRef}
          role="group"
          aria-label={t('product.thumbnails')}
          className="flex gap-2 overflow-x-auto px-3 pb-0.5 pt-2 [scrollbar-width:none] sm:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {images.map((entry, index) => {
            const active = index === safeIndex;
            return (
              <button
                key={entry.url}
                ref={(node) => { thumbRefs.current[index] = node; }}
                type="button"
                onClick={() => onIndexChange(index)}
                aria-label={t('product.imageN', { n: index + 1 })}
                aria-current={active ? 'true' : undefined}
                className={`relative h-12 w-12 shrink-0 overflow-hidden rounded-sm border-2 bg-white transition motion-reduce:transition-none sm:h-14 sm:w-14 ${FOCUS_RING} ${active ? 'border-stone-900 ring-1 ring-stone-900/20 dark:border-white dark:ring-white/30' : 'border-stone-200 opacity-75 hover:opacity-100 dark:border-stone-700'}`}
              >
                {getLevel(entry.url) >= 2 ? (
                  <ImageOff className="m-auto h-5 w-5 text-stone-400" aria-hidden="true" />
                ) : (
                  <img
                    src={getThumb(entry.url, 200)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    width={84}
                    height={84}
                    draggable="false"
                    onError={() => markFailed(entry.url)}
                    className="h-full w-full bg-white object-contain p-1"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}

      {lightboxOpen && count > 0 && (
        <ProductLightbox
          images={images}
          index={safeIndex}
          onIndexChange={onIndexChange}
          onClose={closeLightbox}
          title={title}
          isRtl={isRtl}
        />
      )}
    </div>
  );
}
