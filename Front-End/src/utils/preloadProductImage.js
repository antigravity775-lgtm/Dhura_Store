import { getOptimizedImageUrl, IMAGE_WIDTHS } from './cloudinaryUrl';

const preloaded = new Set();

/** Warm the browser cache with the detail-page image when the user shows intent to open a product. */
export function preloadProductDetailImage(url) {
  if (!url || typeof window === 'undefined') return;
  const src = getOptimizedImageUrl(url, IMAGE_WIDTHS.DETAIL);
  if (!src || preloaded.has(src)) return;
  preloaded.add(src);
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
}
