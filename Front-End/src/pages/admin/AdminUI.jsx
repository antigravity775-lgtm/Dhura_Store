import React from 'react';
import { Loader2, Search } from 'lucide-react';
import { motion } from 'framer-motion';

import {
  themeInputClass,
  themeCardClass,
  themeText,
  themeMuted,
  themeBorderSubtle,
  themeSurfaceGlass,
} from '../../config/themeTokens';

export const adminInputClass = themeInputClass;

export const adminSelectClass = themeInputClass;

export function parseAttrOptions(options) {
  if (!options) return [];
  if (Array.isArray(options)) return options;
  try {
    const parsed = JSON.parse(options);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return String(options).split(',').map((s) => s.trim()).filter(Boolean);
  }
}

export function OptionPicker({
  value,
  onChange,
  options = [],
  multiple = false,
  required = false,
  size = 'md',
  emptyLabel = 'اختر...',
}) {
  const current = multiple
    ? (typeof value === 'string' && value.length > 0 ? value.split(',') : Array.isArray(value) ? value : [])
    : value;

  const pillClass = size === 'sm'
    ? 'px-2.5 py-1 text-[11px] rounded-lg'
    : 'px-3 py-1.5 text-xs rounded-xl';

  if (!options.length) {
    return <p className="text-xs text-slate-400 italic">لا توجد خيارات متاحة</p>;
  }

  const toggle = (opt) => {
    if (multiple) {
      const set = new Set(current);
      set.has(opt) ? set.delete(opt) : set.add(opt);
      onChange(Array.from(set).join(','));
    } else {
      onChange(opt);
    }
  };

  return (
    <div className="flex flex-wrap gap-2" role="listbox" aria-required={required}>
      {!multiple && !required && (
        <button
          type="button"
          onClick={() => onChange('')}
          className={`${pillClass} border font-semibold transition-all ${
            !current
              ? 'bg-slate-200 dark:bg-slate-700 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-gold-300'
          }`}
        >
          {emptyLabel}
        </button>
      )}
      {options.map((opt) => {
        const selected = multiple ? current.includes(opt) : current === opt;
        return (
          <button
            key={opt}
            type="button"
            role="option"
            aria-selected={selected}
            onClick={() => toggle(opt)}
            className={`${pillClass} border font-semibold transition-all ${
              selected
                ? 'bg-gold-50 dark:bg-gold-900/30 border-gold-400 dark:border-gold-600 text-gold-800 dark:text-gold-200 shadow-sm shadow-gold-500/10'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-gold-300 dark:hover:border-gold-700'
            }`}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

export function BooleanPicker({ value, onChange, required = false, size = 'md', trueLabel = 'نعم', falseLabel = 'لا' }) {
  const pillClass = size === 'sm'
    ? 'px-2.5 py-1 text-[11px] rounded-lg'
    : 'px-3 py-1.5 text-xs rounded-xl';
  const strVal = value === '' ? '' : String(value);
  const items = [
    { v: 'true', label: trueLabel },
    { v: 'false', label: falseLabel },
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {!required && (
        <button
          type="button"
          onClick={() => onChange('')}
          className={`${pillClass} border font-semibold transition-all ${
            !strVal
              ? 'bg-slate-200 dark:bg-slate-700 border-slate-300 text-slate-700 dark:text-slate-200'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500'
          }`}
        >
          —
        </button>
      )}
      {items.map(({ v, label }) => (
        <button
          key={v}
          type="button"
          onClick={() => onChange(v)}
          className={`${pillClass} border font-semibold transition-all ${
            strVal === v
              ? 'bg-gold-50 dark:bg-gold-900/30 border-gold-400 text-gold-800 dark:text-gold-200'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-gold-300'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function AdminToolbar({ title, subtitle, icon: Icon, children, actions }) {
  return (
    <div className={`rounded-2xl ${themeBorderSubtle} ${themeSurfaceGlass} p-4 sm:p-5 mb-5 shadow-sm`}>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          {Icon && (
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gold-500 to-amber-600 flex items-center justify-center shadow-md shadow-gold-500/20 flex-shrink-0">
              <Icon className="w-5 h-5 text-white" />
            </div>
          )}
          <div>
            {title && <h2 className={`text-lg sm:text-xl font-black ${themeText}`}>{title}</h2>}
            {subtitle && <p className={`text-xs sm:text-sm ${themeMuted} mt-0.5`}>{subtitle}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

export function AdminSearch({ value, onChange, placeholder, className = '' }) {
  return (
    <div className={`relative ${className}`}>
      <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        type="text"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`${adminInputClass} pr-10`}
      />
    </div>
  );
}

export function AdminFilterChips({ items, value, onChange }) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
      {items.map((item) => (
        <button
          key={item.id ?? item.value}
          type="button"
          onClick={() => onChange(item.id ?? item.value)}
          className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border ${
            value === (item.id ?? item.value)
              ? 'bg-gradient-to-l from-gold-600 to-gold-500 text-white border-gold-500 shadow-md shadow-gold-500/20'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-gold-300'
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

export function AdminCard({ children, className = '', padding = true }) {
  return (
    <div className={`${themeCardClass} ${padding ? 'p-4 sm:p-5' : ''} ${className}`}>
      {children}
    </div>
  );
}

export function AdminEmptyState({ icon: Icon, title, description, action }) {
  return (
    <AdminCard className="text-center py-14">
      {Icon && <Icon className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />}
      <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-1">{title}</h3>
      {description && <p className="text-sm text-slate-500 mb-4 max-w-sm mx-auto">{description}</p>}
      {action}
    </AdminCard>
  );
}

function ShimmerBlock({ className = '' }) {
  return <div className={`skeleton-shimmer rounded-xl ${className}`} aria-hidden />;
}

export function AdminDashboardSkeleton() {
  return (
    <div className="space-y-6 lg:space-y-8">
      <ShimmerBlock className="h-36 sm:h-40 rounded-3xl" />
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
        {[...Array(6)].map((_, i) => (
          <ShimmerBlock key={i} className="h-24 sm:h-28 rounded-2xl" />
        ))}
      </div>
      <div>
        <ShimmerBlock className="h-4 w-32 mb-3 rounded-lg" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {[...Array(4)].map((_, i) => (
            <ShimmerBlock key={i} className="h-16 rounded-2xl" />
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-6">
        <ShimmerBlock className="xl:col-span-2 h-72 sm:h-80 rounded-3xl" />
        <ShimmerBlock className="h-72 sm:h-80 rounded-3xl" />
      </div>
    </div>
  );
}

export function AdminShellSkeleton() {
  return (
    <div className="min-h-screen bg-[#f8f6f1] dark:bg-slate-950 font-sans" dir="rtl">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(218,165,32,0.06),_transparent_50%)] pointer-events-none" />
      <div className="relative flex min-h-screen">
        <aside className="hidden lg:flex w-72 flex-shrink-0 flex-col border-l border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl h-screen p-5 gap-6">
          <div className="flex items-center gap-3">
            <ShimmerBlock className="w-11 h-11 rounded-2xl flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <ShimmerBlock className="h-4 w-24" />
              <ShimmerBlock className="h-3 w-32" />
            </div>
          </div>
          <div className="space-y-5 flex-1">
            {[...Array(4)].map((_, g) => (
              <div key={g} className="space-y-2">
                <ShimmerBlock className="h-2.5 w-16 mx-2" />
                {[...Array(2)].map((_, i) => (
                  <ShimmerBlock key={i} className="h-10 w-full rounded-xl" />
                ))}
              </div>
            ))}
          </div>
          <ShimmerBlock className="h-11 w-full rounded-xl" />
        </aside>
        <div className="flex-1 flex flex-col min-w-0 p-4 sm:p-6 lg:p-8">
          <div className="lg:hidden mb-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ShimmerBlock className="w-9 h-9 rounded-xl" />
              <ShimmerBlock className="h-4 w-28" />
            </div>
          </div>
          <div className="hidden lg:flex items-center justify-between mb-8">
            <div className="space-y-2">
              <ShimmerBlock className="h-7 w-48 rounded-lg" />
              <ShimmerBlock className="h-4 w-64" />
            </div>
          </div>
          <AdminDashboardSkeleton />
          <p className="text-center text-xs text-slate-400 dark:text-slate-500 mt-8 flex items-center justify-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-gold-500" />
            جاري تحضير لوحة التحكم...
          </p>
        </div>
      </div>
    </div>
  );
}

export function AdminTabFallback() {
  return (
    <div className="rounded-3xl border border-slate-200/80 dark:border-slate-700/80 bg-white/60 dark:bg-slate-900/40 p-6 sm:p-8">
      <AdminDashboardSkeleton />
    </div>
  );
}

export function AdminLoading({ label = 'جاري التحميل...' }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col items-center justify-center py-16 sm:py-20 gap-4"
    >
      <div className="relative">
        <div className="absolute inset-0 rounded-2xl bg-gold-500/20 blur-xl animate-pulse" />
        <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-gold-400 to-amber-600 flex items-center justify-center shadow-lg shadow-gold-600/25">
          <Loader2 className="w-7 h-7 text-white animate-spin" />
        </div>
      </div>
      <p className="text-sm font-medium text-slate-600 dark:text-slate-400">{label}</p>
    </motion.div>
  );
}

export function AdminPrimaryButton({ children, className = '', ...props }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-bold text-white bg-gradient-to-l from-gold-600 to-gold-500 hover:from-gold-500 hover:to-gold-400 rounded-xl shadow-md shadow-gold-600/20 transition-all disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function AdminGhostButton({ children, className = '', ...props }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl hover:border-gold-300 transition-all ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function AdminFadeIn({ children, delay = 0, className = '' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.35 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
