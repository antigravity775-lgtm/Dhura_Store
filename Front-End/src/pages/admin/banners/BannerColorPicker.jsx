import React, { useEffect, useRef, useState } from 'react';
import { Palette, X, Check } from 'lucide-react';

export const BANNER_COLOR_SWATCHES = [
  { value: '#1A0A0A', label: 'أسود فاخر' },
  { value: '#A63B54', label: 'وردي طيب' },
  { value: '#631423', label: 'وردي طيب داكن' },
  { value: '#5C0A0A', label: 'عنابي' },
  { value: '#1E3A5F', label: 'كحلي' },
  { value: '#0F766E', label: 'زمردي' },
  { value: '#7C2D12', label: 'بني' },
  { value: '#374151', label: 'رمادي' },
  { value: '#BE123C', label: 'وردي غامق' },
  { value: '#4338CA', label: 'نيلي' },
];

/**
 * Visual color picker dialog — no hex typing for operators.
 */
export default function BannerColorPicker({ value, onChange, label = 'لون الخلفية' }) {
  const [open, setOpen] = useState(false);
  const colorInputRef = useRef(null);
  const current = value || '#1A0A0A';

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div>
      <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">{label}</p>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-gold-400 transition-colors"
      >
        <span
          className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-600 shrink-0 shadow-inner"
          style={{ backgroundColor: current }}
          aria-hidden
        />
        <span className="flex-1 text-right text-sm font-medium text-slate-700 dark:text-slate-200">
          {BANNER_COLOR_SWATCHES.find((s) => s.value.toLowerCase() === current.toLowerCase())?.label || 'لون مخصص'}
        </span>
        <Palette className="w-4 h-4 text-slate-400" />
      </button>

      {open ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <button
            type="button"
            className="absolute inset-0 bg-black/45"
            aria-label="إغلاق"
            onClick={() => setOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={label}
            className="relative w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl p-4"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{label}</h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <div className="grid grid-cols-5 gap-2 mb-4">
              {BANNER_COLOR_SWATCHES.map((swatch) => {
                const selected = swatch.value.toLowerCase() === current.toLowerCase();
                return (
                  <button
                    key={swatch.value}
                    type="button"
                    title={swatch.label}
                    onClick={() => onChange(swatch.value)}
                    className={`relative aspect-square rounded-xl border-2 transition-transform ${
                      selected ? 'border-gold-500 scale-105' : 'border-transparent hover:scale-105'
                    }`}
                    style={{ backgroundColor: swatch.value }}
                  >
                    {selected ? (
                      <Check className="w-4 h-4 text-white absolute inset-0 m-auto drop-shadow" />
                    ) : null}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => colorInputRef.current?.click()}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:border-gold-400"
            >
              <Palette className="w-4 h-4" />
              اختيار لون آخر
            </button>
            <input
              ref={colorInputRef}
              type="color"
              value={current}
              onChange={(e) => onChange(e.target.value)}
              className="sr-only"
              tabIndex={-1}
            />

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="mt-4 w-full py-2.5 rounded-xl bg-gold-600 text-white text-sm font-bold hover:bg-gold-500"
            >
              تم
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
