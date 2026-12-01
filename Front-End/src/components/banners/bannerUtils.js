import { useEffect, useState } from 'react';

export const BANNER_IMPRESSION_KEY = 'teeb_banner_impressions';
export const POPUP_DISMISS_KEY = 'teeb_popup_dismissed';

export function useIsMobile(breakpoint = 767) {
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia(`(max-width: ${breakpoint}px)`).matches;
  });

  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint}px)`);
    const onChange = () => setIsMobile(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [breakpoint]);

  return isMobile;
}

export function getTrackedSet(key = BANNER_IMPRESSION_KEY) {
  try {
    return new Set(JSON.parse(sessionStorage.getItem(key) || '[]'));
  } catch {
    return new Set();
  }
}

export function markTracked(id, key = BANNER_IMPRESSION_KEY) {
  try {
    const set = getTrackedSet(key);
    set.add(id);
    sessionStorage.setItem(key, JSON.stringify([...set]));
  } catch { /* ignore */ }
}

export function getDismissedPopups() {
  try {
    return new Set(JSON.parse(sessionStorage.getItem(POPUP_DISMISS_KEY) || '[]'));
  } catch {
    return new Set();
  }
}

export function markPopupDismissed(id) {
  try {
    const set = getDismissedPopups();
    set.add(id);
    sessionStorage.setItem(POPUP_DISMISS_KEY, JSON.stringify([...set]));
  } catch { /* ignore */ }
}

export function asBannerBool(value, fallback = true) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1') return true;
    if (normalized === 'false' || normalized === '0') return false;
  }
  return fallback;
}

export function normalizeBannerList(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.items)) return data.items;
  if (data && Array.isArray(data.banners)) return data.banners;
  return data ? [data] : [];
}

const DEFAULT_TICKER_SPEED_PX_PER_SEC = 55;
const TICKER_SPEED_MIN = 20;
const TICKER_SPEED_MAX = 150;

export function clampTickerSpeedPxPerSec(value, fallback = DEFAULT_TICKER_SPEED_PX_PER_SEC) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(TICKER_SPEED_MAX, Math.max(TICKER_SPEED_MIN, Math.round(n)));
}

export function filterVisibleBanners(banners, isMobile) {
  const list = normalizeBannerList(banners);
  if (!list.length) return [];
  return list.filter((b) => {
    const showDesktop = asBannerBool(b.showOnDesktop, true);
    const showMobile = asBannerBool(b.showOnMobile, true);
    return isMobile ? showMobile : showDesktop;
  });
}
