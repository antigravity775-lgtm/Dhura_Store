import { useMemo } from 'react';
import useSWR from 'swr';
import * as api from '../services/api';

/**
 * One shared request for every storefront banner.
 *
 * The home page used to fire a separate /banners?placement=… call for the ticker, hero,
 * promo mosaic, popup and footer (each one a DB query on the server). They all share this
 * SWR key now, so SWR sends a single request and every component just filters its placement.
 * Banners change rarely, so the result is kept fresh for 5 minutes.
 */
export const ALL_BANNERS_KEY = 'banners-all';

export function useBanners(placement) {
  const { data, error, isLoading } = useSWR(
    ALL_BANNERS_KEY,
    () => api.getBanners(),
    {
      revalidateOnFocus: false,
      dedupingInterval: 300000,
    },
  );

  const banners = useMemo(() => {
    if (!Array.isArray(data)) return data === undefined ? undefined : [];
    return placement ? data.filter((b) => b.placement === placement) : data;
  }, [data, placement]);

  return { banners, error, isLoading };
}
