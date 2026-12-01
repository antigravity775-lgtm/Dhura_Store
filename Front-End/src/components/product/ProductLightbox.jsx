import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut, ImageOff } from 'lucide-react';
import { useAccessibleDialog } from '../../hooks/useAccessibleDialog';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { getOptimizedImageUrl, getRawCloudinaryUrl } from '../../utils/cloudinaryUrl';
import { centerChildInContainer } from './scrollUtils';

const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;
const SWIPE_DISTANCE = 60;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/**
 * Full-screen image viewer: swipe / arrows / keyboard navigation, double-tap and wheel zoom,
 * pinch-to-zoom and drag-to-pan. Rendered in a portal so sticky ancestors never clip it.
 */
export default function ProductLightbox({ images, index, onIndexChange, onClose, title, isRtl }) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const dialogRef = useRef(null);
  const stageRef = useRef(null);
  const thumbsRef = useRef(null);
  const thumbRefs = useRef([]);
  const pointers = useRef(new Map());
  const gesture = useRef({ mode: null, startX: 0, startY: 0, startTx: 0, startTy: 0, pinchDist: 0, pinchScale: 1, moved: false });
  const lastTap = useRef({ time: 0, x: 0, y: 0 });

  const [view, setView] = useState({ scale: 1, x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [failed, setFailed] = useState({});

  const count = images.length;
  const current = images[index];
  const zoomed = view.scale > 1.01;

  useAccessibleDialog({ isOpen: true, onClose, containerRef: dialogRef });

  const resetView = useCallback(() => setView({ scale: 1, x: 0, y: 0 }), []);

  useEffect(() => { resetView(); }, [index, resetView]);

  // Keep the active thumbnail visible.
  useEffect(() => {
    centerChildInContainer(thumbsRef.current, thumbRefs.current[index], 'x', reducedMotion);
  }, [index, reducedMotion]);

  // Warm the neighbours so navigation feels instant.
  useEffect(() => {
    [index - 1, index + 1].forEach((i) => {
      const entry = images[i];
      if (!entry) return;
      const img = new Image();
      img.src = getOptimizedImageUrl(entry.url, 1800);
    });
  }, [index, images]);

  const clampPan = useCallback((x, y, scale) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || scale <= 1) return { x: 0, y: 0 };
    const maxX = (rect.width * (scale - 1)) / 2;
    const maxY = (rect.height * (scale - 1)) / 2;
    return { x: clamp(x, -maxX, maxX), y: clamp(y, -maxY, maxY) };
  }, []);

  const zoomTo = useCallback((nextScale, clientX, clientY) => {
    setView((prev) => {
      const scale = clamp(nextScale, 1, MAX_SCALE);
      if (scale === 1) return { scale: 1, x: 0, y: 0 };
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect || clientX == null) return { ...prev, scale, ...clampPan(prev.x, prev.y, scale) };
      // Keep the point under the cursor / finger stationary.
      const cx = clientX - (rect.left + rect.width / 2);
      const cy = clientY - (rect.top + rect.height / 2);
      const ratio = scale / prev.scale;
      const pan = clampPan(cx - (cx - prev.x) * ratio, cy - (cy - prev.y) * ratio, scale);
      return { scale, ...pan };
    });
  }, [clampPan]);

  const step = useCallback((direction) => {
    if (count < 2) return;
    onIndexChange((index + direction + count) % count);
  }, [count, index, onIndexChange]);

  // Visual direction: "next" lives at the end side (right in LTR, left in RTL).
  const goPrev = useCallback(() => step(-1), [step]);
  const goNext = useCallback(() => step(1), [step]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'ArrowRight') { event.preventDefault(); (isRtl ? goPrev : goNext)(); }
      else if (event.key === 'ArrowLeft') { event.preventDefault(); (isRtl ? goNext : goPrev)(); }
      else if (event.key === '+' || event.key === '=') zoomTo(view.scale + 0.75);
      else if (event.key === '-') zoomTo(view.scale - 0.75);
      else if (event.key === '0') resetView();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isRtl, goPrev, goNext, zoomTo, resetView, view.scale]);

  // Wheel zoom needs a non-passive listener so the page behind never scrolls.
  useEffect(() => {
    const node = stageRef.current;
    if (!node) return undefined;
    const onWheel = (event) => {
      event.preventDefault();
      const factor = event.deltaY < 0 ? 1.18 : 1 / 1.18;
      zoomTo(view.scale * factor, event.clientX, event.clientY);
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, [zoomTo, view.scale]);

  const onPointerDown = (event) => {
    if (event.target.closest('[data-lightbox-control]')) return;
    stageRef.current?.setPointerCapture?.(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const g = gesture.current;
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      g.mode = 'pinch';
      g.pinchDist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      g.pinchScale = view.scale;
    } else {
      g.mode = 'single';
      g.startX = event.clientX;
      g.startY = event.clientY;
      g.startTx = view.x;
      g.startTy = view.y;
      g.moved = false;
      setDragging(true);
    }
  };

  const onPointerMove = (event) => {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const g = gesture.current;
    if (g.mode === 'pinch' && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      zoomTo(g.pinchScale * (dist / g.pinchDist), (a.x + b.x) / 2, (a.y + b.y) / 2);
      g.moved = true;
    } else if (g.mode === 'single') {
      const dx = event.clientX - g.startX;
      const dy = event.clientY - g.startY;
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) g.moved = true;
      if (zoomed) setView((prev) => ({ ...prev, ...clampPan(g.startTx + dx, g.startTy + dy, prev.scale) }));
    }
  };

  const onPointerUp = (event) => {
    const g = gesture.current;
    const wasSingle = g.mode === 'single';
    pointers.current.delete(event.pointerId);
    if (pointers.current.size === 0) {
      setDragging(false);
      if (wasSingle) {
        const dx = event.clientX - g.startX;
        const dy = event.clientY - g.startY;
        if (!zoomed && Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy) * 1.2) {
          // Swiping toward the start edge reveals the next image.
          const towardStart = isRtl ? dx > 0 : dx < 0;
          (towardStart ? goNext : goPrev)();
        } else if (!g.moved) {
          const now = Date.now();
          const tap = lastTap.current;
          if (now - tap.time < 320 && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) < 30) {
            if (zoomed) resetView(); else zoomTo(DOUBLE_TAP_SCALE, event.clientX, event.clientY);
            lastTap.current = { time: 0, x: 0, y: 0 };
          } else {
            lastTap.current = { time: now, x: event.clientX, y: event.clientY };
          }
        }
      }
      g.mode = null;
    } else if (pointers.current.size === 1) {
      const [rest] = [...pointers.current.values()];
      g.mode = 'single';
      g.startX = rest.x; g.startY = rest.y; g.startTx = view.x; g.startTy = view.y; g.moved = true;
    }
  };

  const PrevIcon = isRtl ? ChevronRight : ChevronLeft;
  const NextIcon = isRtl ? ChevronLeft : ChevronRight;
  const failedLevel = failed[current?.url] || 0;
  const src = current
    ? (failedLevel >= 1 ? getRawCloudinaryUrl(current.url) : getOptimizedImageUrl(current.url, 1800))
    : '';

  const controlClass =
    'flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white motion-reduce:transition-none';

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={t('product.imageViewer')}
      tabIndex={-1}
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-[100] flex flex-col bg-[#0e0c0a]/95 text-white backdrop-blur-sm"
    >
      <div data-lightbox-control className="flex items-center justify-between gap-3 px-3 py-3 sm:px-5">
        <button type="button" onClick={onClose} className={controlClass} aria-label={t('product.closeViewer')}>
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
        <p className="min-w-0 truncate text-xs font-semibold text-white/70" dir="auto">{title}</p>
        <div className="flex items-center gap-2">
          <span dir="ltr" className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold tabular-nums">
            {index + 1} / {count}
          </span>
          <button
            type="button"
            onClick={() => (zoomed ? resetView() : zoomTo(DOUBLE_TAP_SCALE))}
            className={controlClass}
            aria-label={zoomed ? t('product.zoomOut') : t('product.zoomIn')}
          >
            {zoomed ? <ZoomOut className="h-5 w-5" aria-hidden="true" /> : <ZoomIn className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div
        ref={stageRef}
        className={`relative min-h-0 flex-1 select-none overflow-hidden ${zoomed ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'}`}
        style={{ touchAction: 'none' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {failedLevel >= 2 ? (
          <div className="flex h-full w-full items-center justify-center text-white/50">
            <ImageOff className="h-12 w-12" aria-hidden="true" />
          </div>
        ) : (
          <img
            key={current?.url}
            src={src}
            alt={current?.alt || title}
            draggable="false"
            onError={() => setFailed((prev) => ({ ...prev, [current.url]: (prev[current.url] || 0) + 1 }))}
            className="pointer-events-none absolute inset-0 h-full w-full object-contain p-2 sm:p-6"
            style={{
              transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.scale})`,
              transition: dragging || reducedMotion ? 'none' : 'transform 180ms ease-out',
              willChange: 'transform',
            }}
          />
        )}

        {count > 1 && (
          <>
            <button
              type="button"
              data-lightbox-control
              onClick={goPrev}
              className={`${controlClass} absolute start-3 top-1/2 hidden -translate-y-1/2 sm:flex`}
              aria-label={t('product.previousImage')}
            >
              <PrevIcon className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-lightbox-control
              onClick={goNext}
              className={`${controlClass} absolute end-3 top-1/2 hidden -translate-y-1/2 sm:flex`}
              aria-label={t('product.nextImage')}
            >
              <NextIcon className="h-5 w-5" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {count > 1 && (
        <div
          ref={thumbsRef}
          data-lightbox-control
          className="flex gap-2 overflow-x-auto px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 [scrollbar-width:none] sm:justify-center sm:px-5 [&::-webkit-scrollbar]:hidden"
        >
          {images.map((entry, i) => (
            <button
              key={entry.url}
              ref={(node) => { thumbRefs.current[i] = node; }}
              type="button"
              onClick={() => onIndexChange(i)}
              aria-label={t('product.imageN', { n: i + 1 })}
              aria-current={i === index ? 'true' : undefined}
              className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-[#f3efe7] p-1 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white motion-reduce:transition-none ${i === index ? 'ring-2 ring-white' : 'opacity-55 hover:opacity-100'}`}
            >
              <img src={getOptimizedImageUrl(entry.url, 120)} alt="" className="h-full w-full object-contain mix-blend-multiply" loading="lazy" draggable="false" />
            </button>
          ))}
        </div>
      )}

      <p className="sr-only" aria-live="polite">{t('product.imageOf', { n: index + 1, total: count })}</p>
    </div>,
    document.body,
  );
}
