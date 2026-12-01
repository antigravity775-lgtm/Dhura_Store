/** Small WCAG helpers for the admin colour simulator (hex only). */

export function hexToRgb(hex) {
  if (typeof hex !== 'string') return null;
  let h = hex.trim().replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lum([r, g, b]) {
  const f = (v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function contrastRatio(a, b) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  if (!A || !B) return null;
  const l1 = lum(A);
  const l2 = lum(B);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/** Pairs that matter on the storefront. min = WCAG AA threshold. */
export function checkThemeContrast(t) {
  const rows = [
    { id: 'text', label: 'النص على الخلفية', fg: t.text, bg: t.background, min: 4.5 },
    { id: 'textSurface', label: 'النص على البطاقات', fg: t.text, bg: t.surface, min: 4.5 },
    { id: 'muted', label: 'النص الباهت على البطاقات', fg: t.textMuted, bg: t.surface, min: 4.5 },
    { id: 'primaryBtn', label: 'نص الزر الأساسي (أبيض) على اللون الأساسي', fg: '#FFFFFF', bg: t.primary, min: 3 },
    { id: 'sale', label: 'سعر التخفيض على البطاقة', fg: t.sale, bg: t.surface, min: 3 },
  ];
  return rows.map((r) => {
    const ratio = contrastRatio(r.fg, r.bg);
    return { ...r, ratio, pass: ratio != null && ratio >= r.min };
  });
}
