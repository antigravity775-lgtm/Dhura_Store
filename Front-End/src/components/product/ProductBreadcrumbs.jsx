import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { buildBreadcrumbSchema } from '../../utils/structuredData';
import { useLocale } from '../../context/LocaleContext';
import { FOCUS_RING } from './pdpStyles';

/** Direction-aware, translated breadcrumb trail (desktop/tablet) with BreadcrumbList JSON-LD. */
export default function ProductBreadcrumbs({ items }) {
  const { t } = useTranslation();
  const { isRtl } = useLocale();
  const Separator = isRtl ? ChevronLeft : ChevronRight;
  const schema = buildBreadcrumbSchema(items);

  return (
    <>
      {schema && (
        <Helmet>
          <script type="application/ld+json">{JSON.stringify(schema)}</script>
        </Helmet>
      )}
      <nav aria-label={t('product.breadcrumb')} className="hidden text-xs text-stone-500 dark:text-stone-400 sm:block">
        <ol className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0">
          {items.map((item, index) => {
            const last = index === items.length - 1;
            return (
              <li key={`${item.name}-${index}`} className="flex min-w-0 items-center gap-1.5">
                {index > 0 && <Separator className="h-3.5 w-3.5 shrink-0 text-stone-300 dark:text-stone-600" aria-hidden="true" />}
                {last ? (
                  <span aria-current="page" className="max-w-[28ch] truncate font-semibold text-stone-800 dark:text-stone-200">{item.name}</span>
                ) : (
                  <Link to={item.url || '/'} className={`rounded transition-colors hover:text-stone-900 dark:hover:text-white ${FOCUS_RING}`}>{item.name}</Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
