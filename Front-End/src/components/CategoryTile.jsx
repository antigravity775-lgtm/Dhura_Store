/**
 * CategoryTile — عنصر فئة بنمط Shein (مربع مستدير + صورة + اسم)
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { getRawCloudinaryUrl, getResponsiveCloudinarySources } from '../utils/cloudinaryUrl';

const TILE_WIDTHS = [240, 360, 480, 640];

function getCategoryHref(category) {
  const { name, slug } = category;
  return slug
    ? `/category/${encodeURIComponent(slug)}`
    : `/category/${encodeURIComponent(name)}`;
}

function CategoryTileSkeleton() {
  return (
    <div className="flex flex-col items-center gap-1.5 w-full">
      <div className="w-full md:max-w-[104px] md:mx-auto aspect-square rounded-full skeleton-shimmer" />
      <div className="h-2.5 w-[85%] rounded skeleton-shimmer" />
    </div>
  );
}

const CategoryTile = React.memo(({ category, isLoading = false }) => {
  const [imgError, setImgError] = useState(false);

  if (isLoading || !category) return <CategoryTileSkeleton />;

  const { name, iconUrl } = category;
  const hasImage = iconUrl && !imgError;
  const initial = name?.trim()?.charAt(0) || '؟';
  const href = getCategoryHref(category);
  const tileSources = hasImage
    ? getResponsiveCloudinarySources(getRawCloudinaryUrl(iconUrl), { widths: TILE_WIDTHS, fallbackWidth: 360 })
    : null;

  return (
    <Link
      to={href}
      className="group flex flex-col items-center gap-1.5 w-full min-h-[44px] rounded-lg p-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/40 active:scale-[0.98] transition-transform"
      aria-label={`تصفح قسم ${name}`}
    >
      {/* gradient ring + soft glow that lifts on hover */}
      <div className="w-full md:max-w-[104px] md:mx-auto rounded-full p-[2px] md:p-[3px] bg-gradient-to-br from-gold-300 via-gold-500 to-gold-700 shadow-[0_6px_16px_-8px_var(--color-secondary)] transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_14px_24px_-10px_var(--color-secondary)] motion-reduce:transform-none">
      <div className="w-full aspect-square rounded-full overflow-hidden bg-stone-100 dark:bg-stone-800 border-2 md:border-[3px] border-site-surface dark:border-site-surface-dark">
        {hasImage ? (
          <img
            src={tileSources.src}
            srcSet={tileSources.srcSet}
            sizes="(max-width: 640px) 24vw, 120px"
            alt=""
            loading="lazy"
            width={240}
            height={240}
            decoding="async"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-stone-200 dark:bg-stone-700 text-base font-bold text-stone-600 dark:text-stone-300">
            {initial}
          </div>
        )}
      </div>
      </div>

      <span className="text-[10px] sm:text-[11px] md:text-[13px] md:font-bold font-semibold text-site-text dark:text-site-text-dark text-center leading-tight line-clamp-2 w-full px-0.5 group-hover:text-site-sale dark:group-hover:text-site-sale-dark transition-colors">
        {name}
      </span>
    </Link>
  );
});

CategoryTile.displayName = 'CategoryTile';
CategoryTile.Skeleton = CategoryTileSkeleton;

export default CategoryTile;
