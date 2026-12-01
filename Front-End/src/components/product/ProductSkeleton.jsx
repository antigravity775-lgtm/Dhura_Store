import React from 'react';

/** Mirrors the real layout (same aspect ratios) so nothing jumps when data arrives. */
export default function ProductSkeleton() {
  return (
    <div className="min-h-screen bg-white pb-28 dark:bg-stone-950 lg:pb-12" aria-busy="true">
      <div className="mx-auto hidden max-w-6xl px-3 pt-3 sm:block sm:px-6 lg:px-8">
        <div className="skeleton-shimmer h-3 w-48 rounded" />
      </div>
      <div className="mx-auto max-w-6xl sm:px-6 lg:px-8">
        <div className="flex flex-col gap-0 lg:flex-row lg:items-start lg:gap-8 lg:pt-4">
          <div className="w-full lg:w-[52%]">
            <div className="skeleton-shimmer aspect-[4/5] sm:aspect-square" />
            <div className="mt-2 flex gap-2 px-3 sm:px-0">
              {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton-shimmer h-12 w-12 shrink-0 rounded-sm sm:h-14 sm:w-14" />)}
            </div>
          </div>
          <div className="w-full space-y-3 px-3 pt-4 sm:px-0 lg:w-[48%] lg:pt-0">
            <div className="skeleton-shimmer h-5 w-4/5 rounded" />
            <div className="skeleton-shimmer mt-2 h-9 w-2/5 rounded" />
            <div className="skeleton-shimmer h-3 w-1/4 rounded" />
            <div className="skeleton-shimmer mt-4 h-10 w-full rounded-sm" />
            <div className="skeleton-shimmer h-11 w-full rounded-sm" />
          </div>
        </div>
      </div>
    </div>
  );
}
