import { useMemo } from 'react';
import useSWR from 'swr';
import * as api from '../services/api';
import { seededShuffle } from '../utils/shuffle';

const SECTION_COUNT = 8;
const CATEGORY_CAROUSEL_COUNT = 10;
const MIN_PRODUCTS_PER_SECTION = 3;
const MAX_CATEGORY_SECTIONS = 5;
const CATALOG_POOL_SIZE = SECTION_COUNT * 4;

function partitionFeaturedProducts(products, sectionCount = SECTION_COUNT) {
  const pools = new Map();

  for (const p of products) {
    const cat = p.categoryName || String(p.categoryId || 'other');
    if (!pools.has(cat)) pools.set(cat, []);
    pools.get(cat).push(p);
  }

  const diverseCandidates = [];
  const categoryKeys = [...pools.keys()];
  let hasMore = true;

  while (diverseCandidates.length < sectionCount && hasMore) {
    hasMore = false;
    for (const cat of categoryKeys) {
      const pool = pools.get(cat);
      if (pool?.length) {
        diverseCandidates.push(pool.shift());
        hasMore = true;
        if (diverseCandidates.length >= sectionCount) break;
      }
    }
  }

  return [...diverseCandidates, ...products];
}

function buildCategorySectionsFromCatalog(catalog, categories) {
  const byCategory = new Map();

  for (const product of catalog) {
    const catName = product.categoryName;
    if (!catName) continue;
    if (!byCategory.has(catName)) byCategory.set(catName, []);
    byCategory.get(catName).push(product);
  }

  const orderedNames = categories.length > 0
    ? categories.map((c) => c.name).filter((name) => byCategory.has(name))
    : [...byCategory.keys()].sort((a, b) => a.localeCompare(b, 'ar'));

  return orderedNames
    .map((name) => {
      const meta = categories.find((c) => c.name === name);
      const products = (byCategory.get(name) || []).slice(0, CATEGORY_CAROUSEL_COUNT);
      if (products.length < MIN_PRODUCTS_PER_SECTION) return null;

      return {
        id: meta?.id || name,
        name,
        slug: meta?.slug,
        products,
      };
    })
    .filter(Boolean)
    .slice(0, MAX_CATEGORY_SECTIONS);
}

function takeUniqueProducts(candidates, count, usedIds) {
  const result = [];
  for (const p of candidates || []) {
    const id = String(p.id);
    if (usedIds.has(id)) continue;
    result.push(p);
    usedIds.add(id);
    if (result.length >= count) break;
  }
  return result;
}

/**
 * Targeted parallel product fetches for the homepage sections.
 * Cross-section deduplication prevents the same SKU appearing in multiple rails.
 */
export function useHomeProducts(categories = []) {
  // One request for offers + trending + catalog pool (was three).
  const {
    data: homeData,
    error,
    isLoading: homeLoading,
  } = useSWR(
    'home-products-bundle',
    () => api.getHomeProducts({ sectionSize: SECTION_COUNT, catalogSize: CATALOG_POOL_SIZE }),
    {
      revalidateOnFocus: false,
      dedupingInterval: 60000,
    },
  );

  const catalogProducts = homeData?.catalog;
  const offersProducts = homeData?.offers;
  const trendingProducts = homeData?.trending;

  // Per-visit shuffle: new order on every refresh, identical while navigating back and forth.
  const catalog = useMemo(() => seededShuffle(catalogProducts || [], 'home-catalog'), [catalogProducts]);
  const offersShuffled = useMemo(() => seededShuffle(offersProducts || [], 'home-offers'), [offersProducts]);
  const trendingShuffled = useMemo(() => seededShuffle(trendingProducts || [], 'home-trending'), [trendingProducts]);

  const {
    featuredOffers,
    newArrivals,
    featuredProducts,
    trending,
    categorySections,
  } = useMemo(() => {
    const usedIds = new Set();

    const onOffer = offersShuffled.length
      ? offersShuffled
      : catalog.filter((p) => p.isPromoted || p.discountPrice);

    const offers = takeUniqueProducts(onOffer, SECTION_COUNT, usedIds);

    const trendingList = takeUniqueProducts(
      trendingShuffled.length
        ? trendingShuffled
        : catalog.filter((p) => p.isTrending),
      SECTION_COUNT,
      usedIds,
    );

    const sortedNew = [...catalog].sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime(),
    );
    const arrivals = takeUniqueProducts(sortedNew, SECTION_COUNT, usedIds);

    const featuredCandidates = partitionFeaturedProducts(
      catalog.filter((p) => !usedIds.has(String(p.id))),
      SECTION_COUNT * 2,
    );
    const featured = takeUniqueProducts(featuredCandidates, SECTION_COUNT, usedIds);

    const rawCategorySections = buildCategorySectionsFromCatalog(catalog, categories);
    const catSections = rawCategorySections
      .map((section) => ({
        ...section,
        products: takeUniqueProducts(section.products, CATEGORY_CAROUSEL_COUNT, usedIds),
      }))
      .filter((s) => s.products.length >= MIN_PRODUCTS_PER_SECTION);

    return {
      featuredOffers: offers,
      newArrivals: arrivals,
      featuredProducts: featured,
      trending: trendingList,
      categorySections: catSections,
    };
  }, [offersShuffled, trendingShuffled, catalog, categories]);

  const isLoading = homeLoading && !homeData;

  return {
    /** Promoted / special-offer products — not sales-ranked data */
    featuredOffers,
    /** @deprecated use featuredOffers — kept for admin config key compatibility */
    bestSellers: featuredOffers,
    newArrivals,
    featuredProducts,
    trendingProducts: trending,
    categorySections,
    catalogProducts: catalog,
    isLoading,
    error,
  };
}
