import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Megaphone } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import * as api from '../../services/api';
import { getTrackedSet, markTracked, BANNER_IMPRESSION_KEY, clampTickerSpeedPxPerSec } from './bannerUtils';

function announcementLabel(banner) {
  return [banner.title, banner.subtitle, banner.description].filter(Boolean).join(' · ');
}

function isInternalPath(url) {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const host = new URL(url, window.location.origin).hostname.toLowerCase();
    return host === window.location.hostname
      || host === '6eeb.com'
      || host === 'www.6eeb.com'
      || host === 'teeb-store.vercel.app';
  } catch {
    return false;
  }
}

function toInternalPath(url) {
  if (url.startsWith('/')) return url;
  try {
    const u = new URL(url, window.location.origin);
    return `${u.pathname}${u.search}${u.hash}`;
  } catch {
    return url;
  }
}

/**
 * DB-driven ticker (placement=ticker).
 * One message at a time by priority; RTL Arabic; exits right then next item.
 */
export default function AnnouncementBar({ banners, overlay = false }) {
  const navigate = useNavigate();
  const list = Array.isArray(banners) ? banners.filter(Boolean) : [];
  const [index, setIndex] = useState(0);
  const active = list.length ? list[Math.min(index, list.length - 1)] : null;
  const marqueePxPerSec = clampTickerSpeedPxPerSec(active?.tickerSpeed);
  const containerRef = useRef(null);
  const trackRef = useRef(null);
  const [metrics, setMetrics] = useState({ from: 0, to: 0, duration: 6 });
  const [runKey, setRunKey] = useState(0);

  useEffect(() => {
    setIndex(0);
    setRunKey((k) => k + 1);
  }, [list.map((b) => b.id).join(',')]); // eslint-disable-line react-hooks/exhaustive-deps -- reset when banner set changes

  useEffect(() => {
    if (!active?.id) return;
    const tracked = getTrackedSet(BANNER_IMPRESSION_KEY);
    if (tracked.has(active.id)) return;
    markTracked(active.id, BANNER_IMPRESSION_KEY);
    api.trackBannerEvent(active.id, 'impression').catch(() => {});
  }, [active?.id]);

  const measure = useCallback(() => {
    const container = containerRef.current;
    const track = trackRef.current;
    if (!container || !track) return;
    const containerW = container.offsetWidth;
    const contentW = track.scrollWidth;
    if (containerW <= 0 || contentW <= 0) return;
    // RTL: enter from the left, exit to the right
    const from = -contentW;
    const to = containerW;
    const distance = containerW + contentW;
    const duration = Math.max(5, distance / marqueePxPerSec);
    setMetrics({ from, to, duration });
  }, [marqueePxPerSec]);

  useEffect(() => {
    measure();
    const ro = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => measure())
      : null;
    if (containerRef.current) ro?.observe(containerRef.current);
    if (trackRef.current) ro?.observe(trackRef.current);
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure, active?.id, runKey, marqueePxPerSec]);

  const handleClick = useCallback((banner) => {
    if (!banner?.ctaUrl?.trim()) return;
    api.trackBannerEvent(banner.id, 'click').catch(() => {});
    const raw = banner.ctaUrl.trim();
    if (isInternalPath(raw)) {
      navigate(toInternalPath(raw));
      return;
    }
    window.open(raw, '_blank', 'noopener,noreferrer');
  }, [navigate]);

  const onAnimationEnd = useCallback(() => {
    if (list.length <= 1) {
      setRunKey((k) => k + 1);
      return;
    }
    setIndex((i) => (i + 1) % list.length);
    setRunKey((k) => k + 1);
  }, [list.length]);

  if (!list.length || !active) return null;

  const bgStyle = active.bgColor && active.bgColor !== 'transparent'
    ? { backgroundColor: active.bgColor }
    : undefined;
  const label = announcementLabel(active);
  const hasCta = Boolean(active.ctaUrl?.trim());

  return (
    <div
      ref={containerRef}
      className="relative w-full overflow-hidden"
      style={!overlay ? bgStyle : undefined}
      dir="rtl"
    >
      <div
        className={`absolute inset-0 pointer-events-none ${
          overlay
            ? 'bg-black/35 backdrop-blur-md'
            : bgStyle
              ? ''
              : 'bg-gradient-to-l from-gold-600/90 via-gold-500/90 to-gold-600/90'
        }`}
      />
      <div
        key={`${active.id}-${runKey}`}
        ref={trackRef}
        className={`relative z-10 offer-belt-track offer-belt-track--rtl-once flex w-max max-w-none items-center ${
          overlay ? 'min-h-[28px]' : 'min-h-[28px] sm:min-h-[32px]'
        }`}
        style={{
          '--marquee-from': `${metrics.from}px`,
          '--marquee-to': `${metrics.to}px`,
          animationDuration: `${metrics.duration}s`,
        }}
        onAnimationEnd={onAnimationEnd}
      >
        {hasCta ? (
          <button
            type="button"
            onClick={() => handleClick(active)}
            className="inline-flex items-center gap-2 px-4 sm:px-5 py-1.5 text-[11px] sm:text-xs font-bold text-white whitespace-nowrap cursor-pointer hover:opacity-90"
          >
            <Megaphone className="w-3 h-3 text-white/90 flex-shrink-0" aria-hidden />
            <span>{label}</span>
          </button>
        ) : (
          <span className="inline-flex items-center gap-2 px-4 sm:px-5 py-1.5 text-[11px] sm:text-xs font-bold text-white whitespace-nowrap">
            <Megaphone className="w-3 h-3 text-white/90 flex-shrink-0" aria-hidden />
            <span>{label}</span>
          </span>
        )}
      </div>
    </div>
  );
}
