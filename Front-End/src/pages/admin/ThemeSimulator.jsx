import React, { useMemo, useState } from 'react';
import { Sun, Moon, Smartphone, Monitor, Heart, ShoppingBag, Search, CheckCircle2, AlertTriangle } from 'lucide-react';
import { buildThemeVariables, DEFAULT_SITE_CONFIG } from '../../config/siteConfigDefaults';
import { checkThemeContrast } from '../../utils/colorUtils';

/**
 * Live colour simulator. Renders a miniature storefront driven ONLY by the draft
 * theme (CSS variables set on a scoped wrapper), so nothing on the real admin or
 * site changes until the admin presses Save.
 * Uses inline styles + var() (no `dark:` classes) so light/dark preview is
 * independent of the admin's own theme.
 */
const Pill = ({ active, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
      active ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
    }`}
  >
    {children}
  </button>
);

function MockStore({ dark, mobile }) {
  const c = (light, d) => `var(${dark ? d : light})`;
  const bg = c('--color-background', '--color-background-dark');
  const surface = c('--color-surface', '--color-surface-dark');
  const text = c('--color-text', '--color-text-on-dark');
  const muted = c('--color-textMuted', '--color-muted-on-dark');
  const border = c('--color-border', '--color-border-on-dark');
  const sale = c('--color-sale', '--color-sale-on-dark');
  const products = [
    { n: 'عطر عود ملكي', p: '45,000', o: '60,000', badge: '-25%' },
    { n: 'مسك الليل', p: '28,000', o: null, badge: null },
    { n: 'عنبر فاخر', p: '52,000', o: '65,000', badge: '-20%' },
    { n: 'ورد طائفي', p: '33,000', o: null, badge: null },
  ];
  return (
    <div dir="rtl" style={{ background: bg, color: text }} className="text-right">
      {/* announcement */}
      <div style={{ background: 'var(--gold-700)', color: '#fff' }} className="text-[10px] text-center py-1 font-bold">
        توصيل مجاني للطلبات فوق 100,000
      </div>
      {/* header */}
      <div style={{ background: surface, borderBottom: `1px solid ${border}` }} className="flex items-center gap-2 px-3 py-2">
        <span style={{ color: 'var(--gold-600)' }} className="font-black text-sm">TEEB</span>
        <div style={{ border: `1px solid ${border}`, color: muted }} className="flex-1 flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px]">
          <Search className="w-3 h-3" /> ابحث عن عطرك
        </div>
        <ShoppingBag className="w-4 h-4" style={{ color: text }} />
      </div>
      {/* categories */}
      <div className="flex gap-3 justify-center px-3 py-3">
        {['رجالي', 'نسائي', 'عود', 'مسك'].slice(0, mobile ? 4 : 4).map((n) => (
          <div key={n} className="flex flex-col items-center gap-1">
            <div
              className="w-11 h-11 rounded-full p-[2px]"
              style={{ background: 'linear-gradient(135deg,var(--gold-300),var(--gold-500),var(--gold-700))' }}
            >
              <div className="w-full h-full rounded-full" style={{ background: surface, border: `2px solid ${surface}` }} />
            </div>
            <span className="text-[9px] font-bold" style={{ color: text }}>{n}</span>
          </div>
        ))}
      </div>
      {/* section title */}
      <div className="px-3 flex items-center justify-between">
        <span className="text-xs font-black">العروض الحصرية</span>
        <span className="text-[10px] font-bold" style={{ color: 'var(--gold-600)' }}>عرض الكل</span>
      </div>
      {/* cards */}
      <div className={`grid gap-2 p-3 ${mobile ? 'grid-cols-2' : 'grid-cols-4'}`}>
        {products.map((p) => (
          <div key={p.n} style={{ background: surface, border: `1px solid ${border}` }} className="rounded-md overflow-hidden relative">
            <div className="aspect-[4/5]" style={{ background: 'var(--gold-100)' }} />
            {p.badge && (
              <span style={{ background: 'var(--color-sale)', color: '#fff' }} className="absolute top-1.5 right-1.5 text-[9px] font-black px-1.5 py-0.5 rounded">
                {p.badge}
              </span>
            )}
            <Heart className="w-3.5 h-3.5 absolute top-1.5 left-1.5" style={{ color: sale }} />
            <div className="p-1.5">
              <p className="text-[10px] font-bold truncate">{p.n}</p>
              <div className="flex items-baseline gap-1">
                <span className="text-[11px] font-black" style={{ color: p.o ? sale : text }}>{p.p}</span>
                {p.o && <span className="text-[9px] line-through" style={{ color: muted }}>{p.o}</span>}
              </div>
              <div
                className="mt-1 text-center text-[10px] font-bold text-white rounded py-1"
                style={{ background: 'linear-gradient(135deg,var(--gold-500),var(--gold-700))' }}
              >
                أضف للسلة
              </div>
            </div>
          </div>
        ))}
      </div>
      {/* input + chips */}
      <div className="px-3 pb-3 space-y-2">
        <div
          style={{ background: surface, color: muted, border: '1px solid var(--color-focus)', boxShadow: '0 0 0 3px color-mix(in srgb, var(--color-focus) 25%, transparent)' }}
          className="rounded-lg px-2.5 py-1.5 text-[10px]"
        >
          حقل إدخال (حالة التركيز)
        </div>
        <div className="flex gap-1.5 flex-wrap">
          <span style={{ background: dark ? 'var(--color-success-soft-dark)' : 'var(--color-success-soft)', color: 'var(--color-success)' }} className="text-[9px] font-bold px-2 py-0.5 rounded-full">مؤكد</span>
          <span style={{ background: dark ? 'var(--color-warning-soft-dark)' : 'var(--color-warning-soft)', color: 'var(--color-warning)' }} className="text-[9px] font-bold px-2 py-0.5 rounded-full">قيد الانتظار</span>
          <span style={{ background: dark ? 'var(--color-error-soft-dark)' : 'var(--color-error-soft)', color: 'var(--color-error)' }} className="text-[9px] font-bold px-2 py-0.5 rounded-full">ملغي</span>
        </div>
      </div>
    </div>
  );
}

export default function ThemeSimulator({ draft, saved, presets = [], onPickPreset }) {
  const [dark, setDark] = useState(false);
  const [mobile, setMobile] = useState(true);
  const [compare, setCompare] = useState('after'); // 'before' | 'after'

  const draftTheme = useMemo(() => ({ ...DEFAULT_SITE_CONFIG.theme, ...draft }), [draft]);
  const savedTheme = useMemo(() => ({ ...DEFAULT_SITE_CONFIG.theme, ...saved }), [saved]);
  const shown = compare === 'before' ? savedTheme : draftTheme;
  const vars = useMemo(() => buildThemeVariables(shown), [shown]);
  const contrast = useMemo(() => checkThemeContrast(draftTheme), [draftTheme]);
  const failing = contrast.filter((r) => !r.pass).length;
  const changed = JSON.stringify(draftTheme) !== JSON.stringify(savedTheme);

  return (
    <div className="space-y-3 lg:sticky lg:top-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <Pill active={!dark} onClick={() => setDark(false)}><Sun className="w-3 h-3" /> فاتح</Pill>
        <Pill active={dark} onClick={() => setDark(true)}><Moon className="w-3 h-3" /> داكن</Pill>
        <span className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />
        <Pill active={mobile} onClick={() => setMobile(true)}><Smartphone className="w-3 h-3" /> جوال</Pill>
        <Pill active={!mobile} onClick={() => setMobile(false)}><Monitor className="w-3 h-3" /> حاسوب</Pill>
      </div>

      <div className="flex items-center gap-1.5">
        <Pill active={compare === 'before'} onClick={() => setCompare('before')}>قبل (المحفوظ)</Pill>
        <Pill active={compare === 'after'} onClick={() => setCompare('after')}>بعد (تعديلك)</Pill>
        {!changed && <span className="text-[10px] text-slate-400 mr-1">لا توجد تعديلات بعد</span>}
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 p-3 flex justify-center overflow-hidden">
        <div
          style={{ ...vars, width: mobile ? 300 : '100%', maxWidth: '100%' }}
          className="rounded-xl overflow-hidden shadow-lg ring-1 ring-black/5 transition-[width] duration-300"
        >
          <MockStore dark={dark} mobile={mobile} />
        </div>
      </div>

      {presets.length > 0 && (
        <div>
          <p className="text-[11px] font-bold text-slate-500 mb-1.5">لوحات جاهزة منسّقة</p>
          <div className="grid grid-cols-2 gap-1.5">
            {presets.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onPickPreset?.(p.theme)}
                className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-slate-400 text-right"
              >
                <span className="flex -space-x-1 rtl:space-x-reverse">
                  {[p.theme.primary, p.theme.secondary, p.theme.background, p.theme.sale].map((col, i) => (
                    <span key={i} style={{ background: col }} className="w-4 h-4 rounded-full ring-1 ring-black/10" />
                  ))}
                </span>
                <span className="text-[11px] font-bold">{p.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-2.5">
        <p className="text-[11px] font-bold mb-1.5 flex items-center gap-1">
          {failing ? <AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> : <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
          وضوح القراءة (WCAG) {failing ? `— ${failing} تنبيه` : '— ممتاز'}
        </p>
        <ul className="space-y-1">
          {contrast.map((r) => (
            <li key={r.id} className="flex items-center justify-between text-[10px] gap-2">
              <span className="text-slate-600 dark:text-slate-300">{r.label}</span>
              <span className={`font-mono font-bold ${r.pass ? 'text-emerald-600' : 'text-amber-600'}`} dir="ltr">
                {r.ratio ? r.ratio.toFixed(1) : '—'}:1 {r.pass ? '✓' : `(≥${r.min})`}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-[10px] text-slate-400">المعاينة هنا فقط — لا يتغيّر الموقع قبل الضغط على «حفظ».</p>
    </div>
  );
}
