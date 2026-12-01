import { useCallback, useState } from 'react';
import {
  getOptimizedImageUrl,
  getRawCloudinaryUrl,
  getResponsiveCloudinarySources,
} from '../../utils/cloudinaryUrl';

/**
 * Tracks images that failed to load. Level 1 = optimized URL failed (retry with the stored
 * asset URL), level 2 = the stored URL failed too (show a neutral placeholder).
 */
export function useImageFallback(resetKey) {
  const [state, setState] = useState({ key: resetKey, levels: {} });
  const levels = state.key === resetKey ? state.levels : {};

  const markFailed = useCallback((url) => {
    setState((previous) => {
      const base = previous.key === resetKey ? previous.levels : {};
      return { key: resetKey, levels: { ...base, [url]: Math.min((base[url] || 0) + 1, 2) } };
    });
  }, [resetKey]);

  const getLevel = useCallback((url) => levels[url] || 0, [levels]);

  const getSources = useCallback((url, { widths, sizes, fallbackWidth }) => {
    const level = levels[url] || 0;
    if (level >= 1) return { src: getRawCloudinaryUrl(url), srcSet: undefined, sizes: undefined };
    return getResponsiveCloudinarySources(url, { widths, sizes, fallbackWidth });
  }, [levels]);

  const getThumb = useCallback((url, width = 160) => (
    (levels[url] || 0) >= 1 ? getRawCloudinaryUrl(url) : getOptimizedImageUrl(url, width)
  ), [levels]);

  return { markFailed, getLevel, getSources, getThumb };
}
