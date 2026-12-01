/**
 * SeoPanel — admin "SEO" section helper.
 *  1. Google-style result preview that updates while typing, with length guidance.
 *  2. A live check that compares what the real website serves to crawlers
 *     (/sitemap.xml, /robots.txt, the raw home-page HTML) against the database.
 */
import React, { useMemo, useState } from 'react';
import { CheckCircle2, XCircle, AlertTriangle, Loader2, RefreshCw } from 'lucide-react';
import * as api from '../../services/api';

const TITLE_MAX = 60;
const DESC_MAX = 160;

const locs = (xml) => [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
const lastmods = (xml) => [...xml.matchAll(/<lastmod>\s*([^<\s]+)\s*<\/lastmod>/g)].map((m) => m[1]).sort();

function Counter({ value, max, min = 0 }) {
  const n = (value || '').length;
  const tone = n === 0 ? 'text-slate-400' : n > max ? 'text-red-600' : n < min ? 'text-amber-600' : 'text-emerald-600';
  return <span className={`text-[11px] font-mono ${tone}`} dir="ltr">{n}/{max}</span>;
}

export function SerpPreview({ title, description }) {
  const t = (title || '').trim() || 'عنوان الموقع';
  const d = (description || '').trim() || 'اكتب وصفاً يظهر تحت العنوان في نتائج البحث.';
  const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trim()}…` : s);
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
      <p className="text-[11px] font-bold text-slate-400 mb-2">معاينة نتيجة Google</p>
      <div className="flex items-center gap-2 mb-1.5" dir="ltr">
        <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex-shrink-0" />
        <div className="leading-tight">
          <p className="text-[13px] text-slate-800 dark:text-slate-200">TEEB</p>
          <p className="text-[11px] text-slate-500">https://www.6eeb.com</p>
        </div>
      </div>
      <p className="text-[19px] leading-snug text-[#1a0dab] dark:text-[#8ab4f8] font-medium">{cut(t, TITLE_MAX)}</p>
      <p className="text-[13px] leading-relaxed text-slate-600 dark:text-slate-400 mt-1">{cut(d, DESC_MAX)}</p>
    </div>
  );
}

function Row({ state, title, children }) {
  const Icon = state === 'ok' ? CheckCircle2 : state === 'bad' ? XCircle : AlertTriangle;
  const tone = state === 'ok' ? 'text-emerald-600' : state === 'bad' ? 'text-red-600' : 'text-amber-600';
  return (
    <li className="flex gap-2.5 py-2.5">
      <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${tone}`} aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{title}</p>
        {children && <p className="text-xs text-slate-500 leading-relaxed mt-0.5">{children}</p>}
      </div>
    </li>
  );
}

async function fetchText(url) {
  const res = await fetch(url, { cache: 'no-store' });
  return { ok: res.ok, status: res.status, text: await res.text() };
}

export default function SeoPanel({ title, description }) {
  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState(null);

  const run = async () => {
    setBusy(true);
    const out = [];
    try {
      const status = await api.getSeoStatus().catch(() => null);

      // 1) sitemap.xml: what the public site serves vs what the database says
      try {
        const live = await fetchText('/sitemap.xml');
        const liveLocs = new Set(locs(live.text));
        const mods = lastmods(live.text);
        if (!live.ok) {
          out.push({ s: 'bad', t: 'sitemap.xml لا يعمل', d: `الرد: HTTP ${live.status}` });
        } else if (status?.urls) {
          const missing = status.urls.filter((u) => !liveLocs.has(u));
          const extra = [...liveLocs].filter((u) => !status.urls.includes(u));
          if (!missing.length && !extra.length) {
            out.push({ s: 'ok', t: `sitemap.xml مطابق لقاعدة البيانات (${liveLocs.size} رابط)`, d: mods.length ? `آخر تعديل مسجّل: ${mods[mods.length - 1]}` : null });
          } else {
            out.push({
              s: 'bad',
              t: 'sitemap.xml قديم أو مكتوب يدوياً',
              d: `ينقصه ${missing.length} رابط موجود في قاعدة البيانات، وفيه ${extra.length} رابط لم يعد موجوداً. الخادم يعرض ملفاً ثابتاً بدل النسخة الحية — أعد نشر الواجهة بعد تحديث package.json (prebuild).`,
            });
          }
        } else {
          out.push({ s: 'warn', t: `sitemap.xml يعمل (${liveLocs.size} رابط)`, d: 'تعذّر جلب ملخص قاعدة البيانات للمقارنة.' });
        }
      } catch {
        out.push({ s: 'warn', t: 'تعذّر فحص sitemap.xml', d: 'تأكد أنك تفتح اللوحة من الموقع الحقيقي وليس من بيئة التطوير.' });
      }

      // 2) robots.txt
      try {
        const live = await fetchText('/robots.txt');
        const api_ = await api.getSeoApiText('robots.txt').catch(() => null);
        const norm = (x) => x.replace(/\r/g, '').trim();
        if (!live.ok) out.push({ s: 'bad', t: 'robots.txt لا يعمل', d: `HTTP ${live.status}` });
        else if (api_ && norm(live.text) !== norm(api_)) out.push({ s: 'warn', t: 'robots.txt ثابت ولا يطابق نسخة الخادم', d: 'ملف public/robots.txt يتقدّم على النسخة الحية. سيُحذف تلقائياً عند البناء القادم.' });
        else out.push({ s: 'ok', t: 'robots.txt يعمل', d: /Sitemap:/i.test(live.text) ? 'يحتوي على رابط الـ Sitemap.' : 'لا يحتوي على سطر Sitemap.' });
      } catch {
        out.push({ s: 'warn', t: 'تعذّر فحص robots.txt' });
      }

      // 3) raw home-page HTML = what Google sees before running any JavaScript
      try {
        const live = await fetchText('/');
        const doc = new DOMParser().parseFromString(live.text, 'text/html');
        const liveTitle = doc.querySelector('title')?.textContent?.trim() || '';
        const liveDesc = doc.querySelector('meta[name="description"]')?.getAttribute('content')?.trim() || '';
        const ld = doc.querySelectorAll('script[type="application/ld+json"]').length;
        const wantTitle = (title || '').trim();
        const wantDesc = (description || '').trim();
        if (wantTitle && liveTitle !== wantTitle) {
          out.push({ s: 'bad', t: 'عنوان الصفحة الرئيسية في HTML الخام لا يطابق إعدادات SEO', d: `الموقع يعرض: «${liveTitle}» بينما الإعداد: «${wantTitle}». (إن كنت قد غيّرت الإعداد للتو فاحفظه أولاً ثم انتظر دقائق.)` });
        } else {
          out.push({ s: 'ok', t: 'عنوان الصفحة الرئيسية يطابق إعدادات SEO', d: liveTitle });
        }
        if (wantDesc && liveDesc !== wantDesc) {
          out.push({ s: 'bad', t: 'وصف الصفحة الرئيسية في HTML الخام لا يطابق الإعدادات', d: `الموقع يعرض: «${liveDesc.slice(0, 80)}…»` });
        } else {
          out.push({ s: 'ok', t: 'وصف الصفحة الرئيسية يطابق الإعدادات' });
        }
        out.push(ld > 0
          ? { s: 'ok', t: `البيانات المهيكلة (JSON-LD) موجودة: ${ld}` }
          : { s: 'warn', t: 'لا توجد بيانات مهيكلة في HTML الخام', d: 'ستضيفها React بعد التحميل، لكن الأفضل أن تكون في الرد الأول.' });
      } catch {
        out.push({ s: 'warn', t: 'تعذّر فحص الصفحة الرئيسية' });
      }

      if (status?.newestProduct) {
        out.push({ s: 'ok', t: `أحدث منتج في قاعدة البيانات: ${status.newestProduct.title}`, d: `يجب أن يظهر في sitemap خلال دقائق من إضافته.` });
      }
    } finally {
      setRows(out);
      setBusy(false);
    }
  };

  const lenNote = useMemo(() => {
    const notes = [];
    if ((title || '').length > TITLE_MAX) notes.push('العنوان أطول من 60 حرفاً وسيُقصّ في نتائج البحث.');
    if ((description || '').length > DESC_MAX) notes.push('الوصف أطول من 160 حرفاً وسيُقصّ.');
    if ((description || '').length > 0 && (description || '').length < 70) notes.push('الوصف قصير — 120 إلى 160 حرفاً أفضل.');
    return notes;
  }, [title, description]);

  return (
    <div className="space-y-4 mb-5">
      <SerpPreview title={title} description={description} />
      <div className="flex gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-1.5">العنوان <Counter value={title} max={TITLE_MAX} min={20} /></span>
        <span className="flex items-center gap-1.5">الوصف <Counter value={description} max={DESC_MAX} min={70} /></span>
      </div>
      {lenNote.length > 0 && (
        <ul className="text-xs text-amber-700 dark:text-amber-400 list-disc pr-4 space-y-0.5">
          {lenNote.map((n) => <li key={n}>{n}</li>)}
        </ul>
      )}

      <div className="rounded-xl border border-slate-200 dark:border-slate-700">
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-700">
          <div>
            <p className="text-sm font-bold">فحص حيّ: ماذا يرى جوجل الآن؟</p>
            <p className="text-[11px] text-slate-500 mt-0.5">يقارن ما يخدمه الموقع فعلياً بما في قاعدة البيانات وإعداداتك.</p>
          </div>
          <button
            type="button"
            onClick={run}
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-gold-500 text-white disabled:opacity-60"
          >
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            {rows ? 'إعادة الفحص' : 'ابدأ الفحص'}
          </button>
        </div>
        {rows && (
          <ul className="px-4 divide-y divide-slate-100 dark:divide-slate-800">
            {rows.map((r, i) => <Row key={i} state={r.s} title={r.t}>{r.d}</Row>)}
          </ul>
        )}
      </div>
    </div>
  );
}
